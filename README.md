# Splash Hound USA

Website for **Splash Hound USA** — a locally owned dog wash and pet supply store in Sacramento, CA.

> 1908 P St, Sacramento, CA 95811 · (916) 642-8700

The site is two things: the public pages customers see, and a small editor at `/admin` where the
owner changes prices, hours and the pop-up notice without touching code or waiting for a deploy.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Database | Neon (serverless Postgres) |
| Validation | Zod |
| Sessions | `jose` — signed JWT in an httpOnly cookie |
| Styling | Tailwind CSS v4 + per-page CSS files |
| Fonts | Baloo 2 (headings) · Nunito (body) via Google Fonts |
| Deployment | Vercel |

---

## Getting Started

```bash
npm install
```

Create `.env.local` (it is gitignored — never commit it):

```
DATABASE_URL=postgres://...      # Neon connection string, use the pooled one
SESSION_SECRET=...               # 32+ random characters; different in production
```

Create the tables and load the starting content:

```bash
npm run db:setup
```

Give yourself an account, then start the server:

```bash
npm run admin add you@example.com "Your name"
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), or
[/admin](http://localhost:3000/admin) for the editor.

---

## Pages

**Public**

| Route | Description |
|---|---|
| `/` | Home — hero, welcome copy, service & pricing cards |
| `/services` | Self-serve and full-serve wash details |
| `/prices` | Pricing cards, optional upgrades, Manicure Monday special |
| `/visit-us` | Map, address, hours, book appointment |
| `/privacy` | Privacy policy |

**Editor** (sign-in required)

| Route | Description |
|---|---|
| `/admin` | Menu of what can be changed |
| `/admin/hours` | Weekly hours, temporary hours, one-off closures |
| `/admin/notice` | The pop-up notice, with a live preview and a date window |
| `/admin/prices` | Service prices, what each includes, add-ons, weekly special |
| `/admin/people` | Who can sign in |
| `/admin/login` | Sign in |

---

## How content works

Business content lives in the database, not in the JSX. One table, `content`, holds five JSONB
documents, each validated by a Zod schema in `app/lib/schema.ts`:

| Key | Holds |
|---|---|
| `hours` | Weekly hours, temporary overrides, one-off closures |
| `notice` | The pop-up notice and when it shows |
| `prices` | Services, prices, includes, add-ons, weekly special |
| `business` | Name, address, phone, booking link |
| `admins` | Who can sign in |

Two things follow from this that are easy to miss:

**Dates are real dates.** Temporary hours and closures have `starts_on` / `ends_on`, so they turn
themselves on and off. Nothing has to be edited back out when a holiday passes. Day boundaries go
through `Intl.DateTimeFormat` with an explicit `America/Los_Angeles` timezone, because the shop is
in Sacramento and the server runs in UTC.

**Prices are numbers.** `price_from` is numeric and every piece of prose derives from it, so
changing a price in one place updates the prices page, the services page and the home page
sentence together.

Every save also writes to `content_history`, so changes can be traced.

Reads go through `app/lib/content.ts`, which is the only module that queries the database.
If a read fails, it falls back to `app/lib/defaults.ts` so the site still renders.

---

## Who can sign in

Accounts live in the database, so adding or removing someone takes effect on their next request —
no environment variable, no redeploy. Sign-in is an email address only: anyone who knows a listed
address can open the editor, so the list should only contain addresses you control.

Manage accounts at `/admin/people`, or from a terminal:

```bash
npm run admin list
```

`npm run admin add <email> "<label>"` and `npm run admin remove <email>` do the obvious things.
The CLI talks to the database directly, which makes it the way back in if nobody can sign in. It
reads `DATABASE_URL`, so it works against production from a laptop.

Three guards exist to stop the editor being locked shut: the form refuses a save that would empty
the list, it refuses one that removes the person making it, and the CLI refuses to remove the last
account without `--yes`.

If the database cannot be read, the account list is empty and nobody can sign in. That is
deliberate — an outage should not let everyone in.

---

## Project Structure

```
app/
├── admin/                  # The editor. Every screen is a form + a Server Action.
│   ├── hours/ notice/ prices/ people/
│   ├── login/              # Email-only sign-in
│   └── AdminShell.tsx      # Nav, sign-out, page frame
├── components/
│   ├── Header.tsx          # Sticky nav + mobile hamburger
│   ├── Footer.tsx          # Brand, quick links, address
│   ├── ScheduleNotice.tsx  # The pop-up notice (focus trap, Escape, dismissal)
│   ├── NoticeCardBody.tsx  # Notice contents, shared with the admin preview
│   ├── MapEmbed.tsx        # Cookie-gated Google Maps iframe
│   ├── CookieBanner.tsx    # Consent, gates the map
│   ├── LocationSection.tsx # Map + hours
│   └── ScrollToTop.tsx
├── lib/
│   ├── db.ts               # Neon client + schema statements
│   ├── content.ts          # The only module that reads/writes content
│   ├── schema.ts           # Zod schemas and inferred types
│   ├── defaults.ts         # Fallback content when a read fails
│   ├── hours.ts            # Date and timezone logic
│   ├── prices.ts text.ts   # Pure display helpers
│   ├── session.ts dal.ts   # Cookie session, auth checks
│   ├── admins.ts           # Who may sign in
│   └── allowlist.ts sessionSecret.ts   # Pure, unit-tested
├── styles/                 # One file per page, prefixed (prc-, vis-, adm-, svc-)
└── layout.tsx              # Root layout — fonts, metadata, notice

db/
├── schema.sql              # Table definitions
├── seed.mts                # npm run db:setup
└── admin.mts               # npm run admin

tests/                      # node:test, run with TZ=UTC
proxy.ts                    # Optimistic redirect for /admin (not the auth gate)
```

A note on `proxy.ts`: it only checks whether a session cookie is present, so it cannot be relied on
for authorization. Every admin page and every Server Action re-checks the session itself.

---

## Design

**Color tokens**
- Background: `#FFF8F0`
- Primary blue: `#2E5FD9`
- Orange CTA: `#FF8B5E`
- Dark text: `#26314A`
- Border: `#EDE6DA`

**Mobile breakpoint:** `860px`

The admin screens use an `adm-` prefix and their own palette; they do not import the public
stylesheets. The save bar is sticky so it stays reachable on a phone.

---

## Features

- **Mobile nav** — hamburger menu with smooth slide animation; closes on outside click
- **Hero blob** — logo in an organic blob shape; image appears above text on mobile
- **Cookie-gated map** — Google Maps only loads after the visitor accepts cookies
- **Pop-up notice** — scheduled, dismissible, re-shows after an edit, waits for the cookie banner
- **Self-expiring hours** — temporary hours and closures disappear on their own
- **Book Appointment** — all CTA buttons link to [splashhoundusa.setmore.com](https://splashhoundusa.setmore.com)

---

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve a production build |
| `npm test` | Unit tests (`TZ=UTC`, so timezone logic is tested against UTC) |
| `npm run lint` | ESLint |
| `npm run db:setup` | Create tables and seed content |
| `npm run admin` | `list` / `add` / `remove` accounts |

---

## Deployment

Deploys on **Vercel** from `main`. `DATABASE_URL` and `SESSION_SECRET` must both be set for the
Production environment.

Environment variables are read when the app boots, and Vercel does not apply changes to a
deployment that is already running — **after changing one, redeploy.** If `SESSION_SECRET` is
missing, `/admin/login` says so explicitly rather than failing blankly.

Content and accounts are in the database, so editing either takes effect immediately and needs no
deploy at all.
