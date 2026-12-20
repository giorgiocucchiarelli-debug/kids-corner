begin;
alter table public.activity_log add column if not exists attempt_key uuid, add column if not exists attempt_done boolean;
create unique index if not exists activity_log_attempt_key_idx on public.activity_log(user_id,kid,attempt_key);
create index if not exists activity_log_activity_progress_idx on public.activity_log(user_id,kid,game,act,lang,t desc);

create or replace function public.kc_attempt_owner(p_owner uuid,p_kid integer,p_token text)
returns uuid language plpgsql stable security definer set search_path='' as $$
declare o uuid; uid uuid := auth.uid();
begin
 if p_kid is null or p_kid not between 0 and 3 then raise exception 'not authorized' using errcode='42501'; end if;
 if uid is not null then
   o:=coalesce(p_owner,uid);
   if o=uid or exists(select 1 from public.viewers v where v.owner=o and v.kid=p_kid and v.email=lower(auth.jwt()->>'email')) then return o; end if;
 elsif p_token is not null then
   select owner into o from public.kid_tokens where token=p_token and kid=p_kid;
   if o is not null then return o; end if;
 end if;
 raise exception 'not authorized' using errcode='42501';
end $$;
revoke all on function public.kc_attempt_owner(uuid,integer,text) from public,anon,authenticated;

create or replace function public.kc_save_attempt(p_owner uuid,p_kid integer,p_token text,p_attempt uuid,p_game text,p_act text,p_lang text,p_started bigint,p_ok integer,p_ko integer,p_n integer,p_sec integer,p_done boolean,p_stars integer,p_items jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare o uuid := public.kc_attempt_owner(p_owner,p_kid,p_token); ts timestamptz;
begin
 if p_attempt is null or p_game is null or p_game !~ '^[a-z][a-z0-9_-]{0,23}$'
    or p_act is null or p_act !~ '^[a-z][a-z0-9_-]{0,47}$' or (p_lang is not null and p_lang not in ('de','en'))
    or p_started is null or p_started < 0 or p_started > 9999999999999
    or p_n is null or p_n not between 0 and 100 or p_ok is null or p_ok not between 0 and 100 or p_ko is null or p_ko not between 0 and 100
    or p_ok+p_ko>p_n or p_done is null or (p_done and p_ok+p_ko<>p_n)
    or p_sec is null or p_sec not between 0 and 86400 or (p_stars is not null and p_stars not between 0 and 3)
    or (p_items is not null and (jsonb_typeof(p_items)<>'array' or pg_column_size(p_items)>150000)) then
   raise exception 'invalid attempt' using errcode='22023';
 end if;
 ts:=to_timestamp(p_started::double precision/1000);
 if ts > now() + interval '10 minutes' or ts < now() - interval '180 days' then raise exception 'invalid attempt date' using errcode='22023'; end if;
 insert into public.activity_log as a(user_id,t,kid,game,act,lang,ok,ko,n,sec,stars,items,attempt_key,attempt_done)
 values (o,ts,p_kid,p_game,p_act,p_lang,p_ok,p_ko,p_n,p_sec,p_stars,p_items,p_attempt,p_done)
 on conflict(user_id,kid,attempt_key) do update set ok=excluded.ok,ko=excluded.ko,sec=excluded.sec,
   stars=excluded.stars,items=excluded.items,attempt_done=excluded.attempt_done
 where not a.attempt_done and a.game=excluded.game and a.act=excluded.act and a.lang is not distinct from excluded.lang
   and a.n=excluded.n and excluded.ok>=a.ok and excluded.ko>=a.ko
   and (excluded.ok+excluded.ko>a.ok+a.ko or excluded.attempt_done or excluded.sec>=a.sec);
end $$;
revoke all on function public.kc_save_attempt(uuid,integer,text,uuid,text,text,text,bigint,integer,integer,integer,integer,boolean,integer,jsonb) from public;
grant execute on function public.kc_save_attempt(uuid,integer,text,uuid,text,text,text,bigint,integer,integer,integer,integer,boolean,integer,jsonb) to anon,authenticated;

create or replace function public.kc_activity_progress(p_owner uuid,p_kid integer,p_token text,p_game text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare o uuid := public.kc_attempt_owner(p_owner,p_kid,p_token);
begin
 return (select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from (
  select distinct on (act,lang,coalesce(attempt_done,true)) act,lang,game,kid,t,ok,ko,n,attempt_key,attempt_done
    from public.activity_log where user_id=o and kid=p_kid and game=p_game
    order by act,lang,coalesce(attempt_done,true),t desc,id desc
 ) s);
end $$;
revoke all on function public.kc_activity_progress(uuid,integer,text,text) from public;
grant execute on function public.kc_activity_progress(uuid,integer,text,text) to anon,authenticated;

CREATE OR REPLACE FUNCTION public.parent_pull(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o uuid;
begin
  select owner into o from public.kid_tokens where token = p_token and kid = -1;
  if o is null then return null; end if;
  update public.kid_tokens set last_used = now() where token = p_token;
  return json_build_object(
    'kv', (select coalesce(json_object_agg(key, data), '{}'::json) from public.kv where user_id = o),
    'logs', (select coalesce(json_agg(x order by x.t), '[]'::json) from (select id, t, kid, game, act, lang, ok, ko, n, sec, stars, attempt_key, attempt_done from public.activity_log where user_id = o and t > now() - interval '180 days') x),
    'usage', (select coalesce(json_agg(u), '[]'::json) from (select day, kid, game, sec from public.usage where user_id = o and day > current_date - 180) u));
end $function$;
notify pgrst, 'reload schema';
commit;
