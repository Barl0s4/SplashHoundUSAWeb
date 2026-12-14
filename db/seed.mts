/**
 * Create the tables and load the site's current content.
 *
 *   npm run db:setup          # safe: only fills in areas that have no row yet
 *   npm run db:setup -- --force   # overwrite stored content with the defaults
 *
 * Without --force this never overwrites anything, so it is safe to re-run after a
 * schema change without discarding whatever the client has edited.
 *
 * Runs in plain Node via --experimental-strip-types, so it must not import
 * app/lib/content.ts (that module is marked server-only for Next).
 */

import { SCHEMA_STATEMENTS, db } from "../app/lib/db.ts";
import { DEFAULTS } from "../app/lib/defaults.ts";
import { CONTENT_KEYS, contentSchemas } from "../app/lib/schema.ts";

const force = process.argv.includes("--force");

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error(
      "\n  DATABASE_URL is not set.\n\n" +
        "  Add it to .env.local (that file is already gitignored):\n\n" +
        "      DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require\n\n" +
        "  A free Postgres database from neon.com takes about two minutes to create.\n",
    );
    process.exitCode = 1;
    return;
  }

  const sql = db();

  // 1. Validate before touching anything, so a typo in defaults.ts cannot
  //    half-seed the database.
  for (const key of CONTENT_KEYS) {
    const result = contentSchemas[key].safeParse(DEFAULTS[key]);
    if (!result.success) {
      console.error(`\n  Default content for "${key}" is invalid:\n`);
      for (const issue of result.error.issues) {
        console.error(`    - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
      }
      console.error("");
      process.exitCode = 1;
      return;
    }
  }
  console.log(`✓ validated ${CONTENT_KEYS.length} content areas`);

  // 2. Tables. Each statement is idempotent.
  for (const statement of SCHEMA_STATEMENTS) {
    await sql.query(statement);
  }
  console.log("✓ tables ready");

  // 3. Fill in what is missing.
  const existing = new Set(
    ((await sql`select key from content`) as { key: string }[]).map((r) => r.key),
  );

  let inserted = 0;
  let overwritten = 0;
  let skipped = 0;

  for (const key of CONTENT_KEYS) {
    const present = existing.has(key);

    if (present && !force) {
      skipped += 1;
      continue;
    }

    const json = JSON.stringify(DEFAULTS[key]);
    await sql`
      insert into content (key, data, updated_by)
      values (${key}, ${json}::jsonb, 'seed')
          on conflict (key) do update
             set data       = excluded.data,
                 updated_at = now(),
                 updated_by = excluded.updated_by
    `;

    if (present) overwritten += 1;
    else inserted += 1;
  }

  const parts = [`${inserted} added`];
  if (overwritten) parts.push(`${overwritten} overwritten`);
  if (skipped) parts.push(`${skipped} left alone`);
  console.log(`✓ content: ${parts.join(", ")}`);

  if (skipped > 0 && !force) {
    console.log("\n  Re-run with `npm run db:setup -- --force` to reset those to the defaults.");
  }
  console.log("");
}

main().catch((error) => {
  console.error("\n  Setup failed:\n");
  console.error(error);
  console.error("");
  process.exitCode = 1;
});
