-- Kids' Corner: read-only access for a tutor, limited to one child.
-- The family account adds a row per tutor e-mail and child; the tutor signs in with their own account.
create table if not exists public.viewers(
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  email text not null check (email = lower(email)),
  kid int not null,
  kid_name text,
  created_at timestamptz not null default now(),
  primary key(owner,email,kid));
alter table public.viewers enable row level security;
create policy "owner manages viewers" on public.viewers for all to authenticated
  using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
create policy "viewer sees own grants" on public.viewers for select to authenticated
  using (email=lower((select auth.jwt()->>'email')));
create policy "viewer reads log" on public.activity_log for select to authenticated
  using (exists(select 1 from public.viewers v where v.owner=activity_log.user_id and v.kid=activity_log.kid and v.email=lower((select auth.jwt()->>'email'))));
create policy "viewer reads usage" on public.usage for select to authenticated
  using (exists(select 1 from public.viewers v where v.owner=usage.user_id and v.kid=usage.kid and v.email=lower((select auth.jwt()->>'email'))));
create policy "viewer reads progress" on public.kv for select to authenticated
  using (exists(select 1 from public.viewers v where v.owner=kv.user_id and kv.key in ('math:'||v.kid,'de:'||v.kid) and v.email=lower((select auth.jwt()->>'email'))));

-- The tutor can also play WITH that child on their own device: results are saved to the family, for that child only.
alter table public.viewers add column if not exists kid_age int;
create policy "viewer adds log" on public.activity_log for insert to authenticated
  with check (exists(select 1 from public.viewers v where v.owner=activity_log.user_id and v.kid=activity_log.kid and v.email=lower((select auth.jwt()->>'email'))));
create policy "viewer adds usage" on public.usage for insert to authenticated
  with check (exists(select 1 from public.viewers v where v.owner=usage.user_id and v.kid=usage.kid and v.email=lower((select auth.jwt()->>'email'))));
create policy "viewer updates usage" on public.usage for update to authenticated
  using (exists(select 1 from public.viewers v where v.owner=usage.user_id and v.kid=usage.kid and v.email=lower((select auth.jwt()->>'email'))))
  with check (exists(select 1 from public.viewers v where v.owner=usage.user_id and v.kid=usage.kid and v.email=lower((select auth.jwt()->>'email'))));
create policy "viewer saves progress" on public.kv for insert to authenticated
  with check (exists(select 1 from public.viewers v where v.owner=kv.user_id and kv.key in ('math:'||v.kid,'de:'||v.kid) and v.email=lower((select auth.jwt()->>'email'))));
create policy "viewer updates progress" on public.kv for update to authenticated
  using (exists(select 1 from public.viewers v where v.owner=kv.user_id and kv.key in ('math:'||v.kid,'de:'||v.kid) and v.email=lower((select auth.jwt()->>'email'))))
  with check (exists(select 1 from public.viewers v where v.owner=kv.user_id and kv.key in ('math:'||v.kid,'de:'||v.kid) and v.email=lower((select auth.jwt()->>'email'))));
create or replace function public.add_usage_for(p_owner uuid,p_day date,p_kid int,p_game text,p_sec int)
returns void language sql security invoker set search_path='' as $$
  insert into public.usage(user_id,day,kid,game,sec) values(p_owner,p_day,p_kid,p_game,least(greatest(p_sec,0),60))
  on conflict(user_id,day,kid,game) do update set sec=public.usage.sec+excluded.sec;
$$;
revoke execute on function public.add_usage_for(uuid,date,int,text,int) from anon, public;
grant execute on function public.add_usage_for(uuid,date,int,text,int) to authenticated;
