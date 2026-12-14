-- Splash Hound USA — admin content store
--
-- `npm run db:setup` applies this for you (db/seed.ts issues the same statements
-- and then loads the current site content). This file is the canonical reference
-- and can also be applied directly:
--
--   psql "$DATABASE_URL" -f db/schema.sql
--
-- Every statement is idempotent, so re-running is safe.

-- The live content. One row per editable area; the shape of `data` is enforced in
-- TypeScript by the Zod schemas in app/lib/schema.ts, not by Postgres, so the
-- nested price cards can evolve without a migration.
create table if not exists content (
  key        text        primary key,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  updated_by text        not null default ''
);

-- Every previous value, so a mistake is a revert rather than a phone call.
create table if not exists content_history (
  id       bigserial   primary key,
  key      text        not null,
  data     jsonb       not null,
  saved_at timestamptz not null default now(),
  saved_by text        not null default ''
);

create index if not exists content_history_key_saved_at_idx
  on content_history (key, saved_at desc);

-- Sign-in needs no table. An allowlisted email address signs in directly and the
-- session lives in a signed cookie, so there is nothing here to store.
--
-- An earlier magic-link version of this app created a `login_tokens` table. If
-- your database still has it, it is unused and can be dropped:
--
--   drop table if exists login_tokens;
