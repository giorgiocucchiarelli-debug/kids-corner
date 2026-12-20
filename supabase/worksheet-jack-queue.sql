create table public.worksheet_jack_queue (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  source_id uuid not null references public.worksheet_uploads(id) on delete cascade,
  kid smallint not null check(kid between 0 and 3),
  crop bytea,
  status text not null default 'queued' check(status in ('queued','processing','delivered','expired','rejected')),
  created_at timestamptz not null default now(),
  lease_until timestamptz,
  attempts int not null default 0,
  result_message text,
  check(crop is null or octet_length(crop) between 4 and 524288)
);
create index worksheet_jack_queue_pending on public.worksheet_jack_queue(created_at) where status in ('queued','processing');
create unique index worksheet_jack_one_pending on public.worksheet_jack_queue(source_id) where status in ('queued','processing');
alter table public.worksheet_jack_queue enable row level security;
revoke all on public.worksheet_jack_queue from public, anon, authenticated;
create function public.kc_queue_crop_for_jack(p_owner uuid,p_source uuid,p_crop bytea)
returns text language plpgsql security invoker set search_path = '' as $$
declare profile smallint;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text, 66221));
  select kid into profile from public.worksheet_uploads where owner=p_owner and id=p_source and state='ready';
  if not found then return 'not_found'; end if;
  if exists (select 1 from public.worksheet_jack_queue where source_id=p_source and status in ('queued','processing')) then return 'already_queued'; end if;
  if (select count(*) from public.worksheet_jack_queue where owner=p_owner and created_at > now()-interval '1 day') >= 12 then return 'upload_limit'; end if;
  insert into public.worksheet_jack_queue(owner,source_id,kid,crop) values(p_owner,p_source,profile,p_crop);
  return 'queued';
end;
$$;
revoke all on function public.kc_queue_crop_for_jack(uuid,uuid,bytea) from public, anon, authenticated;
grant execute on function public.kc_queue_crop_for_jack(uuid,uuid,bytea) to service_role;
grant select, insert on public.worksheet_jack_queue to service_role;
