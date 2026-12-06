-- Private Storage bucket for Pet Desk Enterprise agency logos.
-- Applied 2026-12-06 after Marc's OK (WDDE-114). Safe to re-run.
--
-- Object names: {account_uuid}.png or {account_uuid}.jpg
-- (the Edge Function stores logo_path as logos/{uuid}.{ext} and strips the logos/ prefix
--  before upload/download — see petdesk/supabase/functions/petdesk/index.ts).
-- Size/MIME caps match the logo action in core.ts (PNG/JPEG, 200 KB).
-- Security model (same as petdesk_* tables): private bucket, RLS on storage.objects,
-- no policies for anon/authenticated; only the Edge Function (service_role) reads/writes.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'petdesk-logos',
  'petdesk-logos',
  false,
  204800,
  array['image/png', 'image/jpeg']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- RLS is already enabled on storage.objects in a standard Supabase project.
-- Do not add INSERT/SELECT/UPDATE/DELETE policies for this bucket: that would
-- open it to anon or authenticated clients. service_role bypasses RLS.
