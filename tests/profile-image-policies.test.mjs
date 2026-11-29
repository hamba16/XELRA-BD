import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

test('profile image policy checks exercise owner access and reject weakened policies', async () => {
  const db = new PGlite();
  try {
    // Only the Storage columns used by this migration. Native Supabase CI runs
    // the same SQL assertions against the provider's actual Storage schema.
    await db.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant usage on schema auth to anon, authenticated;
      create schema storage;
      create table storage.buckets (
        id text primary key, name text, public boolean,
        file_size_limit bigint, allowed_mime_types text[]
      );
      create table storage.objects (
        id uuid primary key default gen_random_uuid(),
        bucket_id text references storage.buckets(id), name text,
        owner_id text, metadata jsonb, unique (bucket_id, name)
      );
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon, authenticated;
      grant select, insert, update, delete on storage.objects to anon, authenticated;
    `);
    await db.exec(readFileSync('supabase/migrations/20261127112000_private_profile_images.sql', 'utf8'));
    const assertions = readFileSync('supabase/tests/profile_avatars.sql', 'utf8');
    await db.exec(assertions);
    await db.exec(`alter policy xelra_profile_images_select_own on storage.objects using (bucket_id = 'xelra-profile-images')`);
    await assert.rejects(() => db.exec(assertions), /owner scope|another profile|peer/i);
    await db.exec('rollback');
  } finally {
    await db.close();
  }
});
