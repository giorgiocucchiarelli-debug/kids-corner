-- Kids' Corner: a child signs in with name + PIN (checked here, on the server) on any device,
-- without the family account. The device then gets a token that can only add that child's
-- rounds, time and game progress. It cannot read anything else.

create table if not exists public.kid_tokens(
  token text primary key,
  owner uuid not null references auth.users on delete cascade,
  kid int not null,
  created_at timestamptz not null default now(),
  last_used timestamptz not null default now());
create table if not exists public.kid_login_fails(
  name text not null,
  at timestamptz not null default now());
create index if not exists kid_login_fails_name_at on public.kid_login_fails(name, at);
alter table public.kid_tokens enable row level security;
alter table public.kid_login_fails enable row level security;
-- (no policies: only the functions below can use these two tables)

create or replace function public.kid_login(p_name text, p_pin text)
returns json language plpgsql security definer set search_path='' as $$
declare r record; k jsonb; i int; n text := lower(trim(coalesce(p_name,''))); fails int; tok text;
begin
  if length(n) < 1 or length(n) > 30 then return null; end if;
  select count(*) into fails from public.kid_login_fails where name = n and at > now() - interval '15 minutes';
  if fails >= 8 then return json_build_object('error','wait'); end if;
  for r in select user_id, data from public.kv where key = 'family' loop
    for i in 0 .. coalesce(jsonb_array_length(r.data->'kids'), 0) - 1 loop
      k := r.data->'kids'->i;
      if lower(trim(k->>'name')) = n and (
           k->>'pin' is null
           or (coalesce(p_pin,'') <> '' and k->>'pin' = encode(sha256(convert_to('kids-corner:kid' || i || ':' || p_pin, 'UTF8')), 'hex'))
         ) then
        tok := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
        insert into public.kid_tokens(token, owner, kid) values (tok, r.user_id, i);
        delete from public.kid_login_fails where name = n;
        return json_build_object('token', tok, 'kid', i, 'name', k->>'name', 'age', (k->>'age')::int);
      end if;
    end loop;
  end loop;
  insert into public.kid_login_fails(name) values (n);
  delete from public.kid_login_fails where at < now() - interval '1 day';
  return null;
end $$;

create or replace function public.kid_add_logs(p_token text, p_rows jsonb)
returns int language plpgsql security definer set search_path='' as $$
declare o uuid; k int; e jsonb; n int := 0; tt timestamptz;
begin
  select owner, kid into o, k from public.kid_tokens where token = p_token and kid >= 0;
  if o is null then raise exception 'bad token'; end if;
  update public.kid_tokens set last_used = now() where token = p_token;
  for e in select * from jsonb_array_elements(coalesce(p_rows,'[]'::jsonb)) limit 2000 loop
    tt := to_timestamp((e->>'t')::double precision / 1000);
    if not exists (select 1 from public.activity_log where user_id = o and kid = k and t = tt) then
      insert into public.activity_log(user_id, t, kid, game, act, lang, ok, ko, n, sec, stars, items)
      values (o, tt, k, left(e->>'game',10), left(e->>'act',20), left(e->>'lang',5),
              coalesce((e->>'ok')::int,0), coalesce((e->>'ko')::int,0), (e->>'n')::int, (e->>'sec')::int, (e->>'stars')::int, e->'items');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

create or replace function public.kid_add_usage(p_token text, p_day date, p_game text, p_sec int)
returns void language plpgsql security definer set search_path='' as $$
declare o uuid; k int;
begin
  select owner, kid into o, k from public.kid_tokens where token = p_token and kid >= 0;
  if o is null then raise exception 'bad token'; end if;
  insert into public.usage(user_id, day, kid, game, sec) values (o, p_day, k, left(p_game,10), least(greatest(p_sec,0), 36000))
  on conflict (user_id, day, kid, game) do update set sec = public.usage.sec + excluded.sec;
end $$;

create or replace function public.kid_save(p_token text, p_game text, p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare o uuid; k int;
begin
  if p_game not in ('math','de') then raise exception 'bad game'; end if;
  select owner, kid into o, k from public.kid_tokens where token = p_token and kid >= 0;
  if o is null then raise exception 'bad token'; end if;
  insert into public.kv(user_id, key, data, updated_at) values (o, p_game || ':' || k, p_data, now())
  on conflict (user_id, key) do update set data = excluded.data, updated_at = now();
end $$;

create or replace function public.kid_pull(p_token text)
returns json language plpgsql security definer set search_path='' as $$
declare o uuid; k int; fam jsonb;
begin
  select owner, kid into o, k from public.kid_tokens where token = p_token and kid >= 0;
  if o is null then return null; end if;
  select data into fam from public.kv where user_id = o and key = 'family';
  return json_build_object('kid', k, 'name', fam->'kids'->k->>'name', 'age', (fam->'kids'->k->>'age')::int,
    'reward_limit', fam->'rewardLimit',
    'math', (select data from public.kv where user_id = o and key = 'math:' || k),
    'de', (select data from public.kv where user_id = o and key = 'de:' || k));
end $$;


-- The parent: the 4-digit parent PIN (checked here) opens the Parents page on any device.
-- A parent token is stored with kid = -1.
create or replace function public.parent_login(p_pin text)
returns json language plpgsql security definer set search_path='' as $$
declare r record; fails int; tok text;
begin
  select count(*) into fails from public.kid_login_fails where name = '#parent' and at > now() - interval '15 minutes';
  if fails >= 8 then return json_build_object('error','wait'); end if;
  for r in select user_id, data from public.kv where key = 'pin' loop
    if coalesce(p_pin,'') <> '' and r.data->>'h' = encode(sha256(convert_to('kids-corner:' || p_pin, 'UTF8')), 'hex') then
      tok := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
      insert into public.kid_tokens(token, owner, kid) values (tok, r.user_id, -1);
      delete from public.kid_login_fails where name = '#parent';
      return json_build_object('token', tok);
    end if;
  end loop;
  insert into public.kid_login_fails(name) values ('#parent');
  return null;
end $$;

create or replace function public.parent_pull(p_token text)
returns json language plpgsql security definer set search_path='' as $$
declare o uuid;
begin
  select owner into o from public.kid_tokens where token = p_token and kid = -1;
  if o is null then return null; end if;
  update public.kid_tokens set last_used = now() where token = p_token;
  return json_build_object(
    'kv', (select coalesce(json_object_agg(key, data), '{}'::json) from public.kv where user_id = o),
    'logs', (select coalesce(json_agg(x order by x.t), '[]'::json) from (select id, t, kid, game, act, lang, ok, ko, n, sec, stars from public.activity_log where user_id = o and t > now() - interval '180 days') x),
    'usage', (select coalesce(json_agg(u), '[]'::json) from (select day, kid, game, sec from public.usage where user_id = o and day > current_date - 180) u));
end $$;

create or replace function public.parent_items(p_token text, p_id bigint)
returns jsonb language sql security definer set search_path='' as $$
  select a.items from public.activity_log a join public.kid_tokens k on k.owner = a.user_id and k.kid = -1 and k.token = p_token where a.id = p_id;
$$;

create or replace function public.parent_save(p_token text, p_key text, p_data jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare o uuid;
begin
  if p_key not in ('family','pin') then raise exception 'bad key'; end if;
  select owner into o from public.kid_tokens where token = p_token and kid = -1;
  if o is null then raise exception 'bad token'; end if;
  insert into public.kv(user_id, key, data, updated_at) values (o, p_key, p_data, now())
  on conflict (user_id, key) do update set data = excluded.data, updated_at = now();
end $$;

revoke execute on function public.kid_login(text,text), public.kid_add_logs(text,jsonb), public.kid_add_usage(text,date,text,int), public.kid_save(text,text,jsonb), public.kid_pull(text),
  public.parent_login(text), public.parent_pull(text), public.parent_items(text,bigint), public.parent_save(text,text,jsonb) from public;
grant execute on function public.kid_login(text,text), public.kid_add_logs(text,jsonb), public.kid_add_usage(text,date,text,int), public.kid_save(text,text,jsonb), public.kid_pull(text),
  public.parent_login(text), public.parent_pull(text), public.parent_items(text,bigint), public.parent_save(text,text,jsonb) to anon, authenticated;
