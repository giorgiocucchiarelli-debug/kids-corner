-- Install in the dedicated Kids' Corner project only, after schema.sql and kid_sync.sql.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kc-worksheets', 'kc-worksheets', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg'];

-- These restrictive policies also block direct access if someone adds a
-- broadly permissive Storage policy. Only the server's service role is used.
create policy kc_worksheets_server_only on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'kc-worksheets') with check (bucket_id <> 'kc-worksheets');

create table public.worksheet_uploads (
  id uuid primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  kid smallint not null check (kid between 0 and 3),
  created_at timestamptz not null default now(),
  bytes int not null check (bytes between 4 and 2097152),
  state text not null default 'pending' check (state in ('pending','ready','deleted','failed'))
);
create index worksheet_uploads_owner_time on public.worksheet_uploads (owner, created_at desc);
alter table public.worksheet_uploads enable row level security;
revoke all on public.worksheet_uploads from public, anon, authenticated;
grant select, update on public.worksheet_uploads to service_role;
grant select on public.kid_tokens to service_role;

-- Serialize uploads per family. Quotas count attempts even after deletion,
-- while inboxes display only successfully stored images.
create function public.kc_reserve_worksheet(
  p_id uuid, p_owner uuid, p_kid smallint, p_bytes int
) returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text, 48321));
  if (select count(*) from public.worksheet_uploads
      where owner = p_owner and created_at > now() - interval '1 day') >= 20
     or (select count(*) from public.worksheet_uploads
         where owner = p_owner and state in ('pending','ready')) >= 100
     or (select count(*) from public.worksheet_uploads
         where owner = p_owner and kid = p_kid and created_at > now() - interval '1 hour') >= 6
  then return false;
  end if;
  insert into public.worksheet_uploads (id, owner, kid, bytes)
  values (p_id, p_owner, p_kid, p_bytes);
  return true;
end;
$$;
revoke all on function public.kc_reserve_worksheet(uuid,uuid,smallint,int) from public, anon, authenticated;
grant execute on function public.kc_reserve_worksheet(uuid,uuid,smallint,int) to service_role;
grant insert on public.worksheet_uploads to service_role;

commit;
