/**
 * The Data Access Layer: the only route from the site to stored content.
 *
 * `import "server-only"` makes a build fail loudly if any of this is ever pulled
 * into a Client Component, which is what keeps DATABASE_URL server-side.
 *
 * Reads are deliberately forgiving. If the row is missing, fails validation, or
 * the database is unreachable, we serve the defaults from lib/defaults.ts, which
 * are the site's current content. A dog wash showing last month's hours is bad; a
 * 500 on every page is worse. Every fallback is logged so the cause is findable.
 *
 * Writes are strict: nothing reaches the database without passing its Zod schema.
 */

import "server-only";

import { cache } from "react";

import { db, isDatabaseConfigured } from "./db.ts";
import { DEFAULTS } from "./defaults.ts";
import { contentSchemas, type ContentKey, type ContentOf } from "./schema.ts";

export type ContentRecord<K extends ContentKey> = {
  data: ContentOf<K>;
  /** When the client last saved. null when serving defaults. */
  updatedAt: Date | null;
  updatedBy: string | null;
  /** Lets callers and tests tell a real read from a fallback. */
  source: "database" | "default";
};

type Row = { data: unknown; updated_at: Date; updated_by: string };

/**
 * Memoized for the duration of one render, so a page that shows hours in two
 * places still issues one query.
 */
const loadRow = cache(async (key: string): Promise<Row | null> => {
  const sql = db();
  const rows = (await sql`
    select data, updated_at, updated_by
      from content
     where key = ${key}
     limit 1
  `) as Row[];
  return rows[0] ?? null;
});

function fallback<K extends ContentKey>(key: K): ContentRecord<K> {
  return {
    data: DEFAULTS[key] as ContentOf<K>,
    updatedAt: null,
    updatedBy: null,
    source: "default",
  };
}

/** Read one content area. Always returns something renderable. */
export async function readContent<K extends ContentKey>(key: K): Promise<ContentRecord<K>> {
  if (!isDatabaseConfigured()) {
    return fallback(key);
  }

  let row: Row | null;
  try {
    row = await loadRow(key);
  } catch (error) {
    console.error(`[content] could not read "${key}" from the database:`, error);
    return fallback(key);
  }

  if (!row) {
    console.warn(`[content] no "${key}" row yet — run \`npm run db:setup\`. Using defaults.`);
    return fallback(key);
  }

  const parsed = contentSchemas[key].safeParse(row.data);
  if (!parsed.success) {
    console.error(
      `[content] stored "${key}" does not match its schema, using defaults:`,
      parsed.error.issues,
    );
    return fallback(key);
  }

  return {
    data: parsed.data as ContentOf<K>,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    source: "database",
  };
}

/**
 * Save one content area, archiving the value it replaces.
 *
 * Throws on invalid input: callers are Server Actions, which must surface the
 * message to the form rather than write partial data.
 */
export async function writeContent<K extends ContentKey>(
  key: K,
  data: unknown,
  savedBy: string,
): Promise<ContentOf<K>> {
  const parsed = contentSchemas[key].safeParse(data);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid ${key} content — ${detail}`);
  }

  const json = JSON.stringify(parsed.data);
  const sql = db();

  // One transaction: the previous value is archived with its own authorship and
  // timestamp, then replaced. Either both happen or neither does.
  await sql.transaction([
    sql`
      insert into content_history (key, data, saved_at, saved_by)
      select key, data, updated_at, updated_by
        from content
       where key = ${key}
    `,
    sql`
      insert into content (key, data, updated_by)
      values (${key}, ${json}::jsonb, ${savedBy})
          on conflict (key) do update
             set data       = excluded.data,
                 updated_at = now(),
                 updated_by = excluded.updated_by
    `,
  ]);

  return parsed.data as ContentOf<K>;
}

export type HistoryEntry = {
  id: string;
  key: ContentKey;
  savedAt: Date;
  savedBy: string;
};

/** The change log for one area, most recent first. */
export async function readHistory(key: ContentKey, limit = 20): Promise<HistoryEntry[]> {
  const sql = db();
  const rows = (await sql`
    select id, key, saved_at, saved_by
      from content_history
     where key = ${key}
     order by saved_at desc
     limit ${limit}
  `) as { id: string | number; key: ContentKey; saved_at: Date; saved_by: string }[];

  return rows.map((r) => ({
    id: String(r.id),
    key: r.key,
    savedAt: r.saved_at,
    savedBy: r.saved_by,
  }));
}

/** Restore an archived value. The value being replaced is itself archived first. */
export async function revertContent(
  key: ContentKey,
  historyId: string,
  savedBy: string,
): Promise<void> {
  const sql = db();
  const rows = (await sql`
    select data
      from content_history
     where id = ${historyId}
       and key = ${key}
     limit 1
  `) as { data: unknown }[];

  if (!rows[0]) {
    throw new Error("That earlier version could not be found.");
  }

  await writeContent(key, rows[0].data, savedBy);
}
