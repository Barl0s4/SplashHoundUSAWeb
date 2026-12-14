/**
 * Manage who can sign in, from the command line.
 *
 * The screen at /admin/people is the normal way to do this. This tool exists
 * for the two cases that screen cannot help with:
 *
 *   - a fresh database with no accounts yet, so nobody can sign in to create one
 *   - everybody locked out
 *
 * It talks to the database directly and needs only DATABASE_URL, so running it
 * on a laptop against the production database is how you recover a deployed
 * site without a redeploy.
 *
 *   npm run admin list
 *   npm run admin add name@example.com "Their Name"
 *   npm run admin remove name@example.com
 */

import { db } from "../app/lib/db.ts";
import { normalizeEmail } from "../app/lib/allowlist.ts";
import { adminsSchema, type AdminsContent } from "../app/lib/schema.ts";

function die(message: string): never {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  die("DATABASE_URL is not set. Add it to .env.local, or run with --env-file pointing at it.");
}

const sql = db();

async function readPeople(): Promise<AdminsContent["people"]> {
  const rows = (await sql`select data from content where key = ${"admins"}`) as { data: unknown }[];
  if (rows.length === 0) return [];

  const parsed = adminsSchema.safeParse(rows[0].data);
  if (!parsed.success) {
    die("The stored account list is not valid. Fix it in the database, or re-create it with `add`.");
  }
  return parsed.data.people;
}

async function writePeople(people: AdminsContent["people"], by: string): Promise<void> {
  const parsed = adminsSchema.safeParse({ people });
  if (!parsed.success) die(`That list is not valid: ${parsed.error.issues[0]?.message}`);

  await sql`
    insert into content (key, data, updated_by)
         values (${"admins"}, ${JSON.stringify(parsed.data)}, ${by})
    on conflict (key) do update
            set data = excluded.data,
                updated_at = now(),
                updated_by = excluded.updated_by
  `;
}

function show(people: AdminsContent["people"]): void {
  if (people.length === 0) {
    console.log("\n  No accounts. Nobody can sign in until you add one.\n");
    return;
  }
  console.log(`\n  ${people.length} account${people.length === 1 ? "" : "s"}:`);
  for (const person of people) {
    console.log(`    ${person.email}${person.label ? `  (${person.label})` : ""}`);
  }
  console.log("");
}

const [command, rawEmail, rawLabel] = process.argv.slice(2);

switch (command) {
  case "list": {
    show(await readPeople());
    break;
  }

  case "add": {
    if (!rawEmail) die("Which address? Usage: npm run admin add name@example.com \"Their Name\"");
    const email = normalizeEmail(rawEmail);

    const people = await readPeople();
    if (people.some((p) => p.email === email)) {
      console.log(`\n  ${email} can already sign in. Nothing changed.`);
      show(people);
      break;
    }

    const next = [...people, { email, label: (rawLabel ?? "").trim() }];
    await writePeople(next, "command line");
    console.log(`\n  Added ${email}. They can sign in straight away — nothing to redeploy.`);
    show(next);
    break;
  }

  case "remove": {
    if (!rawEmail) die("Which address? Usage: npm run admin remove name@example.com");
    const email = normalizeEmail(rawEmail);

    const people = await readPeople();
    const next = people.filter((p) => p.email !== email);

    if (next.length === people.length) {
      console.log(`\n  ${email} was not on the list. Nothing changed.`);
      show(people);
      break;
    }

    // Removing the last account locks everyone out of the website for good,
    // short of coming back to this tool. Make that a deliberate act.
    if (next.length === 0 && process.argv[4] !== "--yes") {
      die(
        `${email} is the only account. Removing it locks everyone out of /admin.\n` +
          "  If you are sure, run the same command again with --yes on the end.",
      );
    }

    await writePeople(next, "command line");
    console.log(`\n  Removed ${email}. They are locked out on their very next click.`);
    show(next);
    break;
  }

  default:
    die(
      "Usage:\n" +
        "    npm run admin list\n" +
        '    npm run admin add name@example.com "Their Name"\n' +
        "    npm run admin remove name@example.com",
    );
}
