"use server";

import { requireAdminForAction } from "../../lib/dal.ts";
import { writeContent } from "../../lib/content.ts";
import { contentSchemas } from "../../lib/schema.ts";
import { revalidateSite } from "../../lib/revalidate.ts";
import { describeIssue } from "../../lib/issues.ts";
import type { SaveState } from "../formState.ts";

export async function savePrices(_previous: SaveState, formData: FormData): Promise<SaveState> {
  const { email } = await requireAdminForAction();

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { ok: false, message: "That form could not be read. Please reload the page." };
  }

  const parsed = contentSchemas.prices.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: describeIssue(issue.path, issue.message) };
  }

  try {
    await writeContent("prices", parsed.data, email);
  } catch (error) {
    console.error("[admin] saving prices failed:", error);
    return { ok: false, message: "Could not save. Please try again." };
  }

  revalidateSite();
  return { ok: true, message: "Saved. Prices are updated everywhere on the website." };
}
