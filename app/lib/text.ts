/**
 * Inline emphasis for admin-entered copy.
 *
 * Several price notes bold a fragment in the middle of a sentence, e.g.
 * "Additional charge of **$5-$40** for larger breeds". Rather than accept HTML
 * from the admin form (which would need sanitising and still be an XSS risk), the
 * client types one plain-text field using *asterisks* and we turn it into typed
 * segments the page renders with its own <strong>.
 *
 * Dependency-free and pure, so it is unit-tested in plain Node.
 */

export type Segment = { text: string; bold: boolean };

/**
 * "Charge of *$5* today" -> [{Charge of ,false},{$5,true},{ today,false}]
 *
 * An unmatched or empty pair of asterisks is treated as literal text, so a stray
 * asterisk can never swallow the rest of the sentence.
 */
export function parseEmphasis(input: string): Segment[] {
  const out: Segment[] = [];
  let rest = input;

  while (rest.length > 0) {
    const open = rest.indexOf("*");
    if (open === -1) {
      out.push({ text: rest, bold: false });
      break;
    }

    const close = rest.indexOf("*", open + 1);
    // No closing asterisk, or nothing between them: keep it as plain text.
    if (close === -1 || close === open + 1) {
      out.push({ text: rest, bold: false });
      break;
    }

    if (open > 0) out.push({ text: rest.slice(0, open), bold: false });
    out.push({ text: rest.slice(open + 1, close), bold: true });
    rest = rest.slice(close + 1);
  }

  return out.filter((s) => s.text.length > 0);
}

/** The inverse, for pre-filling the admin form from stored segments. */
export function renderEmphasis(segments: Segment[]): string {
  return segments.map((s) => (s.bold ? `*${s.text}*` : s.text)).join("");
}

/** Convenience for building seed data and tests. */
export function plain(text: string): Segment[] {
  return [{ text, bold: false }];
}

/** A segment ready to render, possibly as a link. */
export type RenderSegment = Segment & { href?: string };

// 916.642.8700 / (916) 642-8700 / 916-642-8700 / 9166428700
const PHONE_PATTERN = /\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/g;

/**
 * Turn phone numbers inside note copy into `tel:` links.
 *
 * The alternative was inventing a link syntax for the admin form. The client
 * types "Call 916.642.8700 or book online." and gets a tappable number, with
 * nothing to learn and no markup to get wrong. Only digits reach the href, so
 * this cannot produce anything but a `tel:` URL.
 */
export function linkifyPhones(segments: Segment[]): RenderSegment[] {
  const out: RenderSegment[] = [];

  for (const segment of segments) {
    let lastIndex = 0;
    PHONE_PATTERN.lastIndex = 0;

    for (let m = PHONE_PATTERN.exec(segment.text); m; m = PHONE_PATTERN.exec(segment.text)) {
      if (m.index > lastIndex) {
        out.push({ text: segment.text.slice(lastIndex, m.index), bold: segment.bold });
      }
      out.push({
        text: m[0],
        bold: segment.bold,
        href: `tel:${m[0].replace(/\D/g, "")}`,
      });
      lastIndex = m.index + m[0].length;
    }

    if (lastIndex < segment.text.length) {
      out.push({ text: segment.text.slice(lastIndex), bold: segment.bold });
    }
  }

  return out;
}
