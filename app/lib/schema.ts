/**
 * Validation for everything the admin panel can write.
 *
 * Every Server Action parses its input through one of these before it touches the
 * database, so a malformed or hostile payload is rejected at the boundary. Server
 * Actions are reachable by direct POST, not just from our own forms, so this is a
 * security boundary and not merely form politeness.
 *
 * Note what is deliberately NOT here: free-form HTML. Rich text in the price notes
 * is modelled as separate `lead` / `body` / `sub` fields which the page renders into
 * its own markup, so there is no HTML from the admin to sanitise and no XSS surface.
 */

import { z } from "zod";
import { DAY_KEYS, type Hours, type Hhmm, type IsoDate } from "./hours.ts";

/* ── Primitives ────────────────────────────────────────────────────────── */

export const dayKeySchema = z.enum(DAY_KEYS);

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date from the calendar.");

/** Optional date: either a real date or blank, meaning "no limit". */
const optionalIsoDate = z.union([isoDate, z.literal("")]);

const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time from the list.");

/**
 * An image already present in public/images. Restricting the shape keeps a
 * `javascript:` or off-site URL from ever reaching an `src` attribute.
 */
const localImage = z.union([
  z.string().regex(/^\/images\/[A-Za-z0-9._-]+$/, "Choose one of the images listed."),
  z.literal(""),
]);

/**
 * A link target: an internal path or an https URL. Anything else — notably
 * `javascript:` and `data:` — is rejected.
 */
const linkHref = z.union([
  z.string().regex(/^\/[A-Za-z0-9/_-]*$/, "Use a page on this site, like /visit-us."),
  z.string().regex(/^https:\/\/[^\s"'<>]+$/, "Links must start with https://"),
  z.literal(""),
]);

/* ── Hours ─────────────────────────────────────────────────────────────── */

export const dayHoursSchema = z
  .object({
    day: dayKeySchema,
    is_closed: z.boolean(),
    open: hhmm,
    close: hhmm,
  })
  .refine((d) => d.is_closed || d.open < d.close, {
    message: "Closing time has to be after the opening time.",
    path: ["close"],
  });

/** Exactly seven rows, one per day, Mon first. */
export const weekSchema = z
  .array(dayHoursSchema)
  .length(7, "All seven days need a row.")
  .refine(
    (rows) => DAY_KEYS.every((day, i) => rows[i]?.day === day),
    { message: "Days must be in order, Monday first, with no repeats." },
  );

export const hoursOverrideSchema = z
  .object({
    id: z.string().min(1).max(60),
    label: z.string().min(1, "Give these hours a name.").max(60),
    starts_on: isoDate,
    ends_on: isoDate,
    week: weekSchema,
    highlight_days: z.array(dayKeySchema).default([]),
  })
  .refine((o) => o.starts_on <= o.ends_on, {
    message: "The last day can't be before the first day.",
    path: ["ends_on"],
  });

export const closureSchema = z
  .object({
    on: isoDate,
    is_closed: z.boolean(),
    open: hhmm,
    close: hhmm,
    note: z.string().max(80).default(""),
  })
  .refine((c) => c.is_closed || c.open < c.close, {
    message: "Closing time has to be after the opening time.",
    path: ["close"],
  });

export const hoursSchema = z.object({
  week: weekSchema,
  overrides: z.array(hoursOverrideSchema).max(12).default([]),
  closures: z.array(closureSchema).max(40).default([]),
});

/* ── Pop-up notice ─────────────────────────────────────────────────────── */

export const noticeRowSchema = z.object({
  label: z.string().min(1).max(40),
  time: z.string().min(1).max(40),
});

export const noticeSchema = z.object({
  enabled: z.boolean(),
  eyebrow: z.string().max(40).default("Attention"),
  title: z.string().min(1, "The notice needs a title.").max(60),
  subtitle: z.string().max(80).default(""),
  rows: z.array(noticeRowSchema).max(7).default([]),
  image: localImage.default(""),
  image_alt: z.string().max(120).default(""),
  link_href: linkHref.default(""),
  link_label: z.string().max(40).default(""),
  /** Blank means no bound, so the notice shows until it is switched off. */
  starts_on: optionalIsoDate.default(""),
  ends_on: optionalIsoDate.default(""),
});

/* ── Prices ────────────────────────────────────────────────────────────── */

export const segmentSchema = z.object({
  text: z.string().max(240),
  bold: z.boolean().default(false),
});

export const priceNoteSchema = z.object({
  style: z.enum(["plain", "warn"]),
  /**
   * Typed runs of text, built from a single plain-text admin field using
   * *asterisks* (see lib/text.ts). The page renders its own <strong>, so no
   * markup ever crosses the boundary.
   */
  segments: z.array(segmentSchema).max(8).default([]),
  /** The separately-styled trailing fragment on the full-serve warning note. */
  sub: z.string().max(160).default(""),
});

export const serviceSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(60),
  color: z.enum(["blue", "orange"]),
  /**
   * The single source of truth for this service's price. The prices page, the
   * services page and the home-page sentence all derive their copy from this,
   * which is what stops $18 drifting across three files.
   */
  price_from: z.number().int().min(0).max(10000),
  price_to: z.number().int().min(0).max(10000).nullable().default(null),
  /** Overrides the derived string on the prices page only, e.g. "$18 - ALL SIZES". */
  price_text_override: z.string().max(40).default(""),
  description: z.string().max(300).default(""),
  includes_label: z.string().max(40).default("What's included"),
  includes: z.array(z.string().min(1).max(80)).max(20).default([]),
  notes: z.array(priceNoteSchema).max(6).default([]),
  cta_label: z.string().max(40).default(""),
  cta_url: linkHref.default(""),
});

export const addonItemSchema = z.object({
  label: z.string().min(1).max(100),
  price_text: z.string().min(1).max(20),
  /** Drives the existing `prc-addon-price-free` styling. */
  is_free: z.boolean().default(false),
});

export const addonGroupSchema = z.object({
  /** Blank for a card with no sub-headings, like Specialty Shampoos. */
  title: z.string().max(40).default(""),
  items: z.array(addonItemSchema).max(30).default([]),
});

export const addonCardSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(60),
  groups: z.array(addonGroupSchema).max(10).default([]),
});

export const pricesSchema = z.object({
  services: z.array(serviceSchema).max(8).default([]),
  addon_section_label: z.string().max(60).default("Optional Upgrades & Add-Ons"),
  addon_section_sub: z.string().max(160).default(""),
  addon_cards: z.array(addonCardSchema).max(6).default([]),
  weekly_special: z.object({
    enabled: z.boolean().default(true),
    eyebrow: z.string().max(40).default("Weekly Special"),
    title: z.string().max(60).default(""),
    sub: z.string().max(120).default(""),
    cta_label: z.string().max(40).default(""),
    cta_url: linkHref.default(""),
  }),
});

/* ── Business details ──────────────────────────────────────────────────── */

export const businessSchema = z.object({
  phone_display: z.string().max(24),
  /** The dotted form used inside one of the price notes. */
  phone_dotted: z.string().max(24),
  phone_tel: z.string().regex(/^[0-9+]{7,16}$/, "Digits only, no spaces or dashes."),
  address_street: z.string().max(80),
  address_locality: z.string().max(80),
  booking_url: linkHref,
  booking_label: z.string().max(40),
  last_call_note: z.string().max(120).default(""),
});

/* ── The key → schema registry ─────────────────────────────────────────── */

/**
 * Who may sign in. Stored in the database rather than the environment so that
 * adding a person is a save, not a redeploy of the whole site.
 */
export const adminPersonSchema = z.object({
  email: z.email("That is not an email address."),
  label: z.string().trim().max(60).default(""),
});

export const adminsSchema = z.object({
  people: z.array(adminPersonSchema).max(20).default([]),
});

export const contentSchemas = {
  hours: hoursSchema,
  notice: noticeSchema,
  prices: pricesSchema,
  business: businessSchema,
  admins: adminsSchema,
} as const;

export type ContentKey = keyof typeof contentSchemas;
export const CONTENT_KEYS = Object.keys(contentSchemas) as ContentKey[];

export type HoursContent = z.infer<typeof hoursSchema>;
export type NoticeContent = z.infer<typeof noticeSchema>;
export type PricesContent = z.infer<typeof pricesSchema>;
export type AdminsContent = z.infer<typeof adminsSchema>;
export type AdminPerson = z.infer<typeof adminPersonSchema>;
export type BusinessContent = z.infer<typeof businessSchema>;

export type ContentOf<K extends ContentKey> = z.infer<(typeof contentSchemas)[K]>;
export type PriceNote = z.infer<typeof priceNoteSchema>;

/** Compile-time check that the Zod hours shape and the hand-written Hours type agree. */
const _hoursShapesAgree: Hours = {} as HoursContent;
void _hoursShapesAgree;
export type { Hhmm, IsoDate };
