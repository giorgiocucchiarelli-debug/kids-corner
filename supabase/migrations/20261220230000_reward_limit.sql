-- Send the parent's daily limit for the reward game (family.rewardLimit) to the children's devices.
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
notify pgrst, 'reload schema';
