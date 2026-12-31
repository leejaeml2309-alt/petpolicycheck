-- NOT APPLIED. Requires Marc's GO. Apply before deploying the corresponding petdesk function.
-- Private record of airlines returned by Ignav that have no PCC page. NULL = legacy row recorded before this change.
alter table public.petdesk_ignav_fares
  add column if not exists uncovered jsonb,
  add constraint petdesk_ignav_fares_uncovered_arr check (uncovered is null or jsonb_typeof(uncovered) = 'array');
