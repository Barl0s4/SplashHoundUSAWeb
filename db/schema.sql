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

-- Magic-link sign-in. Only the SHA-256 of each token is stored, so a copy of this
-- table does not let anyone sign in.
create table if not exists login_tokens (
  token_hash text        primary key,
  email      text        not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);

-- Supports both the single-use lookup and the per-email rate limit.
create index if not exists login_tokens_email_created_at_idx
  on login_tokens (email, created_at desc);
