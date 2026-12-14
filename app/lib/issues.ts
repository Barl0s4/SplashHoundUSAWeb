/**
 * Turning a Zod issue path into something a shop owner can act on.
 *
 * Zod reports `["week", 0, "close"]`. On its own that reaches the person as
 * "week → 0 → close", which tells them nothing about which box to fix.
 */

const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function dayName(index: unknown): string | null {
  return typeof index === "number" && index >= 0 && index < 7 ? DAY_NAMES[index] : null;
}

/** A human label for where the problem is, or "" when there is nothing useful to say. */
export function describeIssuePath(path: readonly (string | number | symbol)[]): string {
  const parts = path.filter((p) => typeof p !== "symbol") as (string | number)[];
  if (parts.length === 0) return "";

  const [head, index, ...rest] = parts;

  if (head === "week") {
    return dayName(index) ?? "Weekly hours";
  }

  if (head === "overrides") {
    const which = typeof index === "number" ? `Temporary hours #${index + 1}` : "Temporary hours";
    if (rest[0] === "week") {
      const day = dayName(rest[1]);
      return day ? `${which}, ${day}` : which;
    }
    if (rest[0] === "label") return `${which} (name)`;
    if (rest[0] === "starts_on") return `${which} (first day)`;
    if (rest[0] === "ends_on") return `${which} (last day)`;
    return which;
  }

  if (head === "closures") {
    return typeof index === "number" ? `Special day #${index + 1}` : "Special days";
  }

  if (head === "services") {
    return typeof index === "number" ? `Service #${index + 1}` : "Services";
  }

  if (head === "rows") {
    return typeof index === "number" ? `Line #${index + 1}` : "Lines";
  }

  // Nothing special known about this field: use the field name as written.
  return String(head);
}

/** The full sentence shown above the form. */
export function describeIssue(
  path: readonly (string | number | symbol)[],
  message: string,
): string {
  const where = describeIssuePath(path);
  return where ? `${where}: ${message}` : message;
}
