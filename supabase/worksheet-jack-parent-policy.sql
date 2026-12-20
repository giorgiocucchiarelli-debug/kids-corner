create table public.worksheet_jack_approved_owner (
  owner uuid primary key references auth.users(id) on delete cascade
);
alter table public.worksheet_jack_approved_owner enable row level security;
revoke all on public.worksheet_jack_approved_owner from public, anon, authenticated;
grant select on public.worksheet_jack_approved_owner to service_role;
create or replace function public.kc_queue_crop_for_jack(p_owner uuid,p_source uuid,p_crop bytea)
returns text language plpgsql security invoker set search_path = '' as $$
declare profile smallint;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text, 66221));
  if not exists (select 1 from public.worksheet_jack_approved_owner where owner=p_owner) then return 'not_found'; end if;
  select kid into profile from public.worksheet_uploads where owner=p_owner and id=p_source and state='ready';
  if not found then return 'not_found'; end if;
  if exists (select 1 from public.worksheet_jack_queue where source_id=p_source and status in ('queued','processing')) then return 'already_queued'; end if;
  if (select count(*) from public.worksheet_jack_queue where owner=p_owner and created_at > now()-interval '1 day') >= 12 then return 'upload_limit'; end if;
  insert into public.worksheet_jack_queue(owner,source_id,kid,crop) values(p_owner,p_source,profile,p_crop);
  return 'queued';
end;
$$;
