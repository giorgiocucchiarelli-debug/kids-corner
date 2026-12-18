-- Kids' Corner: online sync tables. Every row belongs to the signed-in family account.
create table if not exists public.kv(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key(user_id,key));
create table if not exists public.activity_log(
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  t timestamptz not null default now(),
  kid int not null, game text not null, act text, lang text,
  ok int not null default 0, ko int not null default 0, n int, sec int, stars int);
create index if not exists activity_log_user_t on public.activity_log(user_id,t);
create table if not exists public.usage(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null, kid int not null, game text not null, sec int not null default 0,
  primary key(user_id,day,kid,game));
alter table public.kv enable row level security;
alter table public.activity_log enable row level security;
alter table public.usage enable row level security;
create policy "own kv" on public.kv for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "own log" on public.activity_log for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "own usage" on public.usage for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create or replace function public.add_usage(p_day date,p_kid int,p_game text,p_sec int)
returns void language sql security invoker set search_path='' as $$
  insert into public.usage(user_id,day,kid,game,sec) values((select auth.uid()),p_day,p_kid,p_game,least(greatest(p_sec,0),60))
  on conflict(user_id,day,kid,game) do update set sec=public.usage.sec+excluded.sec;
$$;
revoke execute on function public.add_usage(date,int,text,int) from anon, public;
grant execute on function public.add_usage(date,int,text,int) to authenticated;

-- Exercise details for the Parents page (questions, right answers, the child's answers).
alter table public.activity_log add column if not exists items jsonb;
