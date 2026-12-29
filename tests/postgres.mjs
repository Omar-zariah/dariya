import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readdirSync, readFileSync } from 'node:fs'

// Disposable Postgres. Emulate only the Supabase interfaces used by these migrations.
const db = new PGlite({extensions:{pgcrypto}})
let step = 'bootstrap'
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    grant usage on schema auth, storage to authenticated, anon;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    create table auth.users(id uuid primary key, email text, raw_app_meta_data jsonb default '{}', raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    grant select,insert,delete on storage.objects to authenticated;
    create function storage.foldername(text) returns text[] language sql immutable as
      $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
  `)
  const dir='supabase/migrations/'
  for (const f of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()) {
    step=f
    await db.exec(readFileSync(dir+f,'utf8'))
  }
  step='policy assertions'
  await db.exec(readFileSync('tests/rls.sql','utf8'))
  console.log('PASS: migrations and rollback-only PostgreSQL policy assertions')
} catch(e) {
  console.error(step,e.code,e.message,e.position,e.where)
  process.exitCode=1
} finally {await db.close()}
