"use server";

import { requireAdminForAction } from "../../lib/dal.ts";
import { normalizeEmail } from "../../lib/allowlist.ts";
import { writeContent } from "../../lib/content.ts";
import { contentSchemas } from "../../lib/schema.ts";
import { describeIssue } from "../../lib/issues.ts";
import { revalidateSite } from "../../lib/revalidate.ts";
import type { SaveState } from "../formState.ts";

export async function savePeople(_previous: SaveState, formData: FormData): Promise<SaveState> {
  const { email } = await requireAdminForAction();

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { ok: false, message: "That form could not be read. Please reload the page." };
  }

  const parsed = contentSchemas.admins.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: describeIssue(issue.path, issue.message) };
  }

  // Normalise and de-duplicate: two rows differing only by capitals are one
  // person, and storing both would make the list lie about who has access.
  const people: { email: string; label: string }[] = [];
  const seen = new Set<string>();
  for (const person of parsed.data.people) {
    const address = normalizeEmail(person.email);
    if (!address || seen.has(address)) continue;
    seen.add(address);
    people.push({ email: address, label: person.label });
  }

  // Two lockout guards. The database is the only source of accounts now, so a
  // save that empties the list, or that removes the person making it, would
  // shut the editor for good — recoverable only from a terminal.
  if (people.length === 0) {
    return {
      ok: false,
      message:
        "That would leave nobody able to sign in, so the editor could not be opened again. Keep at least one person on the list.",
    };
  }

  const me = normalizeEmail(email);
  if (!people.some((p) => p.email === me)) {
    return {
      ok: false,
      message:
        "That would remove your own access and sign you out. If you mean to hand over, add the other person first, then have them remove you.",
    };
  }

  try {
    await writeContent("admins", { people }, email);
  } catch (error) {
    console.error("[admin] could not save the people list:", error);
    return { ok: false, message: "That could not be saved. Please try again." };
  }

  revalidateSite();

  const count = people.length;
  return {
    ok: true,
    message: `Saved. ${count} ${count === 1 ? "person" : "people"} can sign in, straight away — nothing to redeploy.`,
  };
}
