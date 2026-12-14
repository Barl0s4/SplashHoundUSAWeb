/**
 * The site's content exactly as it is hardcoded today.
 *
 * Two jobs:
 *  1. `db/seed.ts` inserts this, so switching the pages over to the database
 *     changes nothing a customer can see.
 *  2. `lib/content.ts` falls back to it if a stored row is missing or fails
 *     validation, so a bad write degrades the site to "how it looks now"
 *     instead of crashing it.
 *
 * Transcribed from app/data/hours.ts, app/components/ScheduleNotice.tsx and
 * app/prices/page.tsx. Only type-only imports here, so plain Node can load it.
 */

import type {
  AdminsContent,
  BusinessContent,
  HoursContent,
  NoticeContent,
  PricesContent,
} from "./schema.ts";

/* ── Hours (app/data/hours.ts) ─────────────────────────────────────────── */

export const defaultHours: HoursContent = {
  week: [
    { day: "Mon", is_closed: false, open: "10:30", close: "17:00" },
    { day: "Tue", is_closed: true, open: "10:30", close: "17:00" },
    { day: "Wed", is_closed: false, open: "10:30", close: "17:00" },
    { day: "Thu", is_closed: false, open: "10:30", close: "17:00" },
    { day: "Fri", is_closed: false, open: "10:30", close: "17:00" },
    { day: "Sat", is_closed: false, open: "09:00", close: "17:00" },
    { day: "Sun", is_closed: false, open: "09:00", close: "17:00" },
  ],
  // The old `ThanksgivingHours` export, now a dated block instead of a
  // commented-out JSX island. It has already expired, so it renders nowhere —
  // which is the point: it switches itself off.
  overrides: [
    {
      id: "thanksgiving-2026",
      label: "Thanksgiving Hours",
      starts_on: "2026-11-23",
      ends_on: "2026-11-28",
      week: [
        { day: "Mon", is_closed: false, open: "10:30", close: "17:00" },
        { day: "Tue", is_closed: true, open: "10:30", close: "17:00" },
        { day: "Wed", is_closed: false, open: "10:30", close: "15:00" },
        { day: "Thu", is_closed: true, open: "10:30", close: "17:00" },
        { day: "Fri", is_closed: true, open: "10:30", close: "17:00" },
        { day: "Sat", is_closed: false, open: "12:00", close: "17:00" },
        { day: "Sun", is_closed: false, open: "09:00", close: "17:00" },
      ],
      highlight_days: ["Wed", "Sat"],
    },
  ],
  // The old `specialHours`, with real dates so past ones stop advertising
  // themselves. Jul 4 and Sep 7 are already behind us and will not render.
  closures: [
    { on: "2026-07-04", is_closed: true, open: "10:30", close: "17:00", note: "" },
    { on: "2026-09-07", is_closed: true, open: "10:30", close: "17:00", note: "" },
    { on: "2026-12-31", is_closed: false, open: "10:30", close: "15:00", note: "" },
  ],
};

/* ── Pop-up notice (app/components/ScheduleNotice.tsx) ─────────────────── */

export const defaultNotice: NoticeContent = {
  enabled: true,
  eyebrow: "Attention",
  title: "Limited Schedule",
  subtitle: "Fri 12/18 and Sat 12/19",
  rows: [
    { label: "12/18 Fri", time: "10:30 AM – 4:00 PM" },
    { label: "12/19 Sat", time: "12:00 PM – 5:00 PM" },
  ],
  image: "/images/SplashHoundUSALogo.jpeg",
  image_alt: "Splash Hound USA — Dog Wash & Pet Supply",
  link_href: "",
  link_label: "",
  starts_on: "",
  // The notice is about 12/18-12/19, so it now clears itself on the 20th
  // instead of waiting for someone to edit the file.
  ends_on: "2026-12-19",
};

/* ── Prices (app/prices/page.tsx) ──────────────────────────────────────── */

export const defaultPrices: PricesContent = {
  services: [
    {
      id: "self-serve",
      title: "Self-Serve Wash",
      color: "blue",
      price_from: 18,
      price_to: null,
      price_text_override: "$18 - ALL SIZES",
      description:
        "Tubs, towels, shampoo & heated dryers included. No appointment needed.",
      includes_label: "What's included",
      includes: [
        "Warm Hydro Massage Foaming Bath",
        "Scented Shampoo",
        "Blueberry Facial Scrub",
        "Ear Cleaner",
        "Scrubbers",
        "Towels",
        "Grooming Brushes & Combs",
        "Nail Clippers",
        "Blow Dryers",
      ],
      notes: [
        {
          style: "plain",
          segments: [
            { text: "No appointment necessary.", bold: true },
            { text: " Last call is 30 minutes before closing.", bold: false },
          ],
          sub: "",
        },
      ],
      cta_label: "",
      cta_url: "",
    },
    {
      id: "full-serve",
      title: "Full-Serve Wash",
      color: "orange",
      price_from: 35,
      price_to: 85,
      price_text_override: "",
      description:
        "Bath, dry, brush & nails — we do the work. Ask in-store for size-based pricing.",
      includes_label: "What's included",
      includes: [
        "Warm Hydro Massage Foaming Bath",
        "Shampoo & Conditioner",
        "Ears Cleaned",
        "Cage-Free Blow Dry & Brush Out",
        "Nails Clipped",
      ],
      notes: [
        {
          style: "warn",
          // No emphasis here: the live markup renders this sentence plain.
          segments: [
            {
              text:
                "Additional charge of $5–$40 for larger breeds, long hair, matted, or difficult dogs.",
              bold: false,
            },
          ],
          sub: "We do not offer hair cutting or shaving services.",
        },
        {
          style: "plain",
          segments: [
            { text: "By appointment.", bold: true },
            { text: " Call 916.642.8700 or book online.", bold: false },
          ],
          sub: "",
        },
      ],
      cta_label: "Book Appointment →",
      cta_url: "https://splashhoundusa.setmore.com",
    },
  ],
  addon_section_label: "Optional Upgrades & Add-Ons",
  addon_section_sub: "Available with any wash — just ask us in-store.",
  addon_cards: [
    {
      id: "shampoos",
      title: "Specialty Shampoos",
      groups: [
        {
          title: "",
          items: [
            { label: "Oatmeal Shampoo (Dry Skin, Dandruff)", price_text: "$1", is_free: false },
            { label: "Flea & Tick Shampoo", price_text: "$1", is_free: false },
            { label: "Whitening & Brightening Shampoo", price_text: "$1", is_free: false },
            { label: "Dark Hair Enhancing Shampoo", price_text: "$1", is_free: false },
            { label: "Odor Control Shampoo", price_text: "$1", is_free: false },
            { label: "Oatmeal Conditioner", price_text: "$1", is_free: false },
            { label: "Cream Rinse / Conditioner", price_text: "$1", is_free: false },
            { label: "Skunk Odor Treatment", price_text: "$5", is_free: false },
            { label: "Furminator® Shed-Less Treatment", price_text: "$5", is_free: false },
          ],
        },
      ],
    },
    {
      id: "other",
      title: "Other Add-Ons",
      groups: [
        {
          title: "Nail Trim",
          items: [
            { label: "With Full-Service Bath", price_text: "FREE", is_free: true },
            { label: "With Self-Service Bath", price_text: "$10", is_free: false },
            { label: "Nail Trim Only (no bath)", price_text: "$16", is_free: false },
          ],
        },
        {
          title: "Teeth Brushing",
          items: [
            { label: "You-Do-It (includes toothbrush & paste)", price_text: "$1", is_free: false },
            { label: "We-Do-It", price_text: "$5", is_free: false },
          ],
        },
        {
          title: "Anal Gland Expression",
          items: [
            { label: "With Full or Self Serve Bath", price_text: "$10", is_free: false },
            { label: "Gland Expression Only (no bath)", price_text: "$16", is_free: false },
          ],
        },
      ],
    },
  ],
  weekly_special: {
    enabled: true,
    eyebrow: "Weekly Special",
    title: "Manicure Monday",
    sub: "$10 nail trim · Every Monday.",
    cta_label: "Visit Us →",
    cta_url: "/visit-us",
  },
};

/* ── Business details ──────────────────────────────────────────────────── */

export const defaultBusiness: BusinessContent = {
  phone_display: "(916) 642-8700",
  phone_dotted: "916.642.8700",
  phone_tel: "9166428700",
  address_street: "1908 P St",
  address_locality: "Sacramento, CA 95811",
  booking_url: "https://splashhoundusa.setmore.com",
  booking_label: "Book Appointment →",
  last_call_note: "Last call is 30 minutes before closing.",
};

/**
 * Empty on purpose. This is also the fallback when the database cannot be read,
 * which makes sign-in fail closed: no accounts means nobody gets in, rather
 * than a database outage letting everyone through.
 */
const defaultAdmins: AdminsContent = { people: [] };

export const DEFAULTS = {
  hours: defaultHours,
  notice: defaultNotice,
  prices: defaultPrices,
  business: defaultBusiness,
  admins: defaultAdmins,
} as const;
