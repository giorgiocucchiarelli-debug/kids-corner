begin;
create or replace function public.kc_activity_progress(p_owner uuid,p_kid integer,p_token text,p_game text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare o uuid := public.kc_attempt_owner(p_owner,p_kid,p_token);
begin
 return (
  with scoped as materialized(
   select id,act,lang,game,kid,t,ok,ko,n,attempt_key,attempt_done,items
   from public.activity_log where user_id=o and kid=p_kid and game=p_game
  ), latest as (
   select distinct on (act,lang,coalesce(attempt_done,true))
    act,lang,game,kid,t,ok,ko,n,attempt_key,attempt_done,null::text as legacy_title
   from scoped order by act,lang,coalesce(attempt_done,true),t desc,id desc
  ), story_history as (
   select distinct on (s.act,s.lang,story.title)
    s.act,s.lang,s.game,s.kid,s.t,s.ok,s.ko,s.n,s.attempt_key,s.attempt_done,story.title as legacy_title
   from scoped s
   cross join lateral jsonb_array_elements(case when jsonb_typeof(s.items)='array' then s.items else '[]'::jsonb end) as detail(item)
   cross join lateral (select substring(detail.item->>'q' from '^Best summary – (.{1,150})$') as title) story
   where p_game='de' and s.attempt_key is null and s.act in ('mj','cook','dino','soccer') and story.title is not null
   order by s.act,s.lang,story.title,s.t desc,s.id desc
  )
  select coalesce(jsonb_agg(to_jsonb(result)),'[]'::jsonb)
  from (select * from latest union all select * from story_history) result
 );
end $$;
notify pgrst, 'reload schema';
commit;
