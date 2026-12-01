import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { database, id } from './helpers/database.mjs';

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

test('complete migration history keeps native and mapped Auth0 avatar ownership', async () => {
  const { db, value } = await database({ storage: true });
  try {
    await db.exec(readFileSync('supabase/tests/profile_avatars.sql', 'utf8'));
    await db.query("insert into rbac.external_identities(issuer,audience,subject,person_id) values('https://avatar.uk.auth0.com/','avatar-client','auth0|owner',$1)",[id(2)]);
    await db.query("insert into storage.objects(bucket_id,name) values('xelra-profile-images',$1)",[id(3)+'/avatar.jpg']);
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({iss:'https://avatar.uk.auth0.com/',aud:'avatar-client',sub:'auth0|owner'})]);
    await db.exec('set role authenticated');
    await db.query("insert into storage.objects(bucket_id,name) values('xelra-profile-images',$1)",[id(2)+'/avatar.jpg']);
    assert.equal(await value('select count(*)::int from storage.objects'),1);
    await assert.rejects(() => db.query("update storage.objects set name=$1 where name=$2",[id(1)+'/avatar.jpg',id(2)+'/avatar.jpg']),/row-level security/);
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({iss:'https://other.uk.auth0.com/',aud:'avatar-client',sub:'auth0|owner'})]);
    assert.equal(await value('select count(*)::int from storage.objects'),0);
    await assert.rejects(() => db.query("insert into storage.objects(bucket_id,name) values('xelra-profile-images',$1)",[id(1)+'/avatar.jpg']),/row-level security/);
    await db.exec('reset role');
  } finally { await db.close(); }
});
