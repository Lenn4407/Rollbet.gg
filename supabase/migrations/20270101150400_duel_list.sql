-- One call for the duels page: open duels plus the caller's recent ones. Says which are yours without exposing account ids.
create function public.duel_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]') from (
    select d.created_at, jsonb_build_object('id', d.id, 'bet', d.bet, 'n', d.seats, 'pot', d.pot, 'status', d.status, 'hash', d.seed_hash, 'seed', d.seed, 'win', d.winner_seat,
      'creator', d.creator = auth.uid(), 'seat', (select seat from public.duel_players where duel_id = d.id and user_id = auth.uid()),
      'p', (select jsonb_agg(jsonb_build_object('n', name, 'r', roll) order by seat) from public.duel_players where duel_id = d.id)) j
    from public.duels d
    where d.status = 'open' or (d.status = 'done' and d.created_at > now() - interval '1 day' and exists (select 1 from public.duel_players where duel_id = d.id and user_id = auth.uid()))
    order by d.created_at desc limit 60) x $$;
revoke all on function public.duel_list() from public, anon;
grant execute on function public.duel_list() to authenticated;
