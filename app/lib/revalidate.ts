import "server-only";

import { revalidatePath } from "next/cache";

/**
 * Refresh the whole public site after a save.
 *
 * Blanket invalidation on purpose: the notice lives in the root layout and so
 * appears on every page, hours appear on two, and prices on three. Saves happen
 * a few times a month, so there is nothing to gain from being surgical — and a
 * per-field mapping is something that can silently fall out of date.
 */
export function revalidateSite(): void {
  revalidatePath("/", "layout");
}
