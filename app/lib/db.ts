/**
 * The Postgres connection.
 *
 * Deliberately the only file that knows which database this is: swapping Neon for
 * Supabase, RDS or a local Postgres is a change here and nowhere else.
 *
 * The client is created lazily. Importing this module must never throw, because
 * Next.js imports it while building, and a build that dies on a missing env var is
 * far more confusing than a request that reports one.
 */

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function db(): NeonQueryFunction<false, false> {
  if (client) return client;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local for local work and to the " +
        "hosting provider's environment variables for the deployed site.",
    );
  }

  client = neon(url);
  return client;
}

/** The DDL from db/schema.sql, as separate statements for the HTTP driver. */
export const SCHEMA_STATEMENTS: string[] = [
  `create table if not exists content (
     key        text        primary key,
     data       jsonb       not null,
     updated_at timestamptz not null default now(),
     updated_by text        not null default ''
   )`,
  `create table if not exists content_history (
     id       bigserial   primary key,
     key      text        not null,
     data     jsonb       not null,
     saved_at timestamptz not null default now(),
     saved_by text        not null default ''
   )`,
  `create index if not exists content_history_key_saved_at_idx
     on content_history (key, saved_at desc)`,
  `create table if not exists login_tokens (
     token_hash text        primary key,
     email      text        not null,
     created_at timestamptz not null default now(),
     expires_at timestamptz not null,
     used_at    timestamptz
   )`,
  `create index if not exists login_tokens_email_created_at_idx
     on login_tokens (email, created_at desc)`,
];
