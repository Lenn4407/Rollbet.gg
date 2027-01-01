-- Rollbet games. Every result is decided here, from the player's seed pair, with one set of odds
-- for everyone. The old page's "Rig Control" has no counterpart: no function takes a forced outcome.

create function private.r2(n numeric) returns numeric language sql immutable set search_path = '' as $$ select trunc(n, 2) $$;

-- Takes the bet and opens a seed for an instant game.
create function private.open_bet(g text, b numeric) returns private.seeds language plpgsql security definer set search_path = '' as $$
declare p public.profiles := private.lock_me(); gm public.games := private.game(g);
begin
  b := private.check_bet(b, gm.min_bet, gm.max_bet);
  perform private.move(p.id, -b, 'bet', g);
  return private.next_seed(p.id);
end $$;

-- Same, for games with several steps.
create function private.open_round(g text, b numeric, st jsonb) returns private.rounds language plpgsql security definer set search_path = '' as $$
declare s private.seeds; r private.rounds;
begin
  perform private.lock_me();
  if exists (select 1 from private.rounds where user_id = auth.uid() and game = g) then perform private.fail('Finish your current game first.'); end if;
  s := private.open_bet(g, b);
  insert into private.rounds(user_id, game, bet, server_seed, client_seed, nonce, state)
    values (s.user_id, g, b, s.server_seed, s.client_seed, s.nonce, st) returning * into r;
  return r;
end $$;

create function private.get_round(g text) returns private.rounds language plpgsql security definer set search_path = '' as $$
declare r private.rounds;
begin
  perform private.lock_me();
  select * into r from private.rounds where user_id = auth.uid() and game = g;
  if not found then perform private.fail('No game in progress.'); end if;
  return r;
end $$;

create function private.close_round(r private.rounds, mult numeric, pay numeric, d jsonb) returns numeric language plpgsql security definer set search_path = '' as $$
begin
  delete from private.rounds where user_id = r.user_id and game = r.game;
  return private.settle(r.user_id, r.game, r.bet, mult, pay, d || jsonb_build_object('nonce', r.nonce));
end $$;

-- ---------- Cases ----------
create function private.pull(p_case int, u numeric) returns public.case_drops language sql stable security definer set search_path = '' as $$
  select (d).* from (select d, sum(chance) over (order by tier) c, sum(chance) over () t from public.case_drops d where case_id = p_case) x
  where u * t < c order by c limit 1 $$;

create function public.play_case(p_case int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.cases; s private.seeds; d public.case_drops; bal numeric;
begin
  select * into c from public.cases where id = p_case and enabled;
  if not found then perform private.fail('Unknown case.'); end if;
  s := private.open_bet('cases', c.price);
  d := private.pull(c.id, private.rnd(s.server_seed, s.client_seed, s.nonce, 0));
  bal := private.settle(s.user_id, 'cases', c.price, round(d.value / c.price, 4), d.value, jsonb_build_object('case', c.id, 'tier', d.tier, 'item', d.item_id, 'nonce', s.nonce));
  return jsonb_build_object('tier', d.tier, 'item', d.item_id, 'value', d.value, 'balance', bal);
end $$;

-- ---------- Case battles (against bots, which pull from the same drop tables) ----------
create function public.play_battle(p_cases int[], p_mode text, p_version text default 'std', p_cursed boolean default false, p_terminal boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s private.seeds; teams jsonb; n int; k int; i int; r int; cur int := 0; cost numeric; d public.case_drops;
  pulls jsonb := '[]'; rw jsonb; tot numeric[]; sc numeric[]; pot numeric := 0; ts numeric; best numeric; tied int[] := '{}'; w int; win jsonb; pay numeric := 0; bal numeric; tie_u numeric;
begin
  teams := case p_mode when '1v1' then '[[0],[1]]' when '1v1v1' then '[[0],[1],[2]]' when '1v1v1v1' then '[[0],[1],[2],[3]]'
    when '1v1v1v1v1v1' then '[[0],[1],[2],[3],[4],[5]]' when '2v2' then '[[0,1],[2,3]]' when '2v2v2' then '[[0,1],[2,3],[4,5]]' when '3v3' then '[[0,1,2],[3,4,5]]' end::jsonb;
  if teams is null then perform private.fail('Unknown battle mode.'); end if;
  if p_version is null or p_version not in ('std','grp') then perform private.fail('Unknown battle version.'); end if;
  k := coalesce(cardinality(p_cases), 0);
  if k < 1 or k > 12 then perform private.fail('Pick 1 to 12 cases.'); end if;
  select sum(c.price), count(*) into cost, r from unnest(p_cases) x join public.cases c on c.id = x and c.enabled;
  if r <> k then perform private.fail('Unknown case.'); end if;
  s := private.open_bet('battles', cost);
  n := (select sum(jsonb_array_length(t)) from jsonb_array_elements(teams) t);
  tot := array_fill(0::numeric, array[n]); sc := tot;
  for r in 1..k loop
    rw := '[]';
    for i in 1..n loop
      d := private.pull(p_cases[array_lower(p_cases, 1) + r - 1], private.rnd(s.server_seed, s.client_seed, s.nonce, cur)); cur := cur + 1;
      tot[i] := tot[i] + d.value; pot := pot + d.value;
      if not coalesce(p_terminal, false) or r = k then sc[i] := sc[i] + d.value; end if;
      rw := rw || jsonb_build_object('tier', d.tier, 'item', d.item_id, 'value', d.value);
    end loop;
    pulls := pulls || jsonb_build_array(rw);
  end loop;
  tie_u := private.rnd(s.server_seed, s.client_seed, s.nonce, cur);
  if p_version = 'grp' then win := (select jsonb_agg(g) from generate_series(0, n - 1) g);
  else
    for i in 0..jsonb_array_length(teams) - 1 loop
      ts := (select sum(sc[v::int + 1]) from jsonb_array_elements_text(teams->i) v);
      if best is null or (case when p_cursed then ts < best else ts > best end) then best := ts; tied := array[i]; elsif ts = best then tied := tied || i; end if;
    end loop;
    w := tied[1 + floor(tie_u * cardinality(tied))::int]; win := teams->w;
  end if;
  if win @> '0' then pay := private.r2(pot / jsonb_array_length(win)); end if;
  bal := private.settle(s.user_id, 'battles', cost, round(pay / cost, 4), pay, jsonb_build_object('mode', p_mode, 'version', p_version, 'cases', p_cases, 'nonce', s.nonce));
  return jsonb_build_object('cost', cost, 'pulls', pulls, 'totals', to_jsonb(tot), 'pot', pot, 'winners', win, 'payout', pay, 'balance', bal);
end $$;

-- ---------- Roll ----------
create function private.bust(u numeric, rtp numeric, mx numeric) returns numeric language sql immutable set search_path = '' as
$$ select least(mx, greatest(1, trunc(rtp / (1 - u), 2))) $$;

create function public.play_roll(p_bet numeric, p_target numeric) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb := (private.game('roll')).config; s private.seeds; m numeric; pay numeric := 0; bal numeric;
begin
  if p_target is null or p_target = 'NaN'::numeric or p_target < 1.01 or p_target > (c->>'max')::numeric or p_target <> trunc(p_target, 2) then perform private.fail('Pick a multiplier from 1.01 to ' || (c->>'max')); end if;
  s := private.open_bet('roll', p_bet);
  m := private.bust(private.rnd(s.server_seed, s.client_seed, s.nonce, 0), (c->>'rtp')::numeric, (c->>'max')::numeric);
  if p_target <= m then pay := private.r2(p_bet * p_target); end if;
  bal := private.settle(s.user_id, 'roll', p_bet, case when pay > 0 then p_target else 0 end, pay, jsonb_build_object('target', p_target, 'landed', m, 'nonce', s.nonce));
  return jsonb_build_object('landed', m, 'win', p_target <= m, 'payout', pay, 'balance', bal);
end $$;

-- ---------- Upgrader ----------
create function public.play_upgrader(p_bet numeric, p_item int, p_over boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb := (private.game('upgrader')).config; it public.items; s private.seeds; ch numeric; r numeric; w boolean; bal numeric;
begin
  select * into it from public.items where id = p_item;
  if not found then perform private.fail('Select an item first.'); end if;
  perform private.check_bet(p_bet, 0.01, 1e15);
  if p_bet >= it.price then perform private.fail('Your amount must be below the item price.'); end if;
  ch := least((c->>'max_chance')::numeric, p_bet / it.price * (c->>'rtp')::numeric * 100);
  if ch < 0.01 then perform private.fail('Win chance is too low.'); end if;
  s := private.open_bet('upgrader', p_bet);
  r := private.rnd(s.server_seed, s.client_seed, s.nonce, 0) * 100;
  w := case when coalesce(p_over, false) then r >= 100 - ch else r < ch end;
  bal := private.settle(s.user_id, 'upgrader', p_bet, case when w then round(it.price / p_bet, 4) else 0 end, case when w then it.price else 0 end, jsonb_build_object('item', it.id, 'chance', round(ch, 4), 'roll', round(r, 4), 'nonce', s.nonce));
  return jsonb_build_object('chance', round(ch, 4), 'roll', round(r, 4), 'win', w, 'payout', case when w then it.price else 0 end, 'balance', bal);
end $$;

-- ---------- Mines ----------
create function private.mines_mult(k int, t int, m int, rtp numeric) returns numeric language plpgsql immutable set search_path = '' as $$
declare x numeric := rtp; i int;
begin for i in 0..k - 1 loop x := x * (t - i) / (t - m - i); end loop; return trunc(x, 2); end $$;

create function public.mines_start(p_bet numeric, p_grid int, p_mines int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds; t int := p_grid * p_grid; a int[]; i int; j int; x int;
begin
  if p_grid is null or p_grid not between 3 and 6 or p_mines is null or p_mines not between 1 and t - 1 then perform private.fail('Invalid grid or mine count.'); end if;
  r := private.open_round('mines', p_bet, '{}');
  a := array(select generate_series(0, t - 1));
  for i in reverse t..2 loop
    j := 1 + floor(private.rnd(r.server_seed, r.client_seed, r.nonce, t - i) * i)::int; x := a[i]; a[i] := a[j]; a[j] := x;
  end loop;
  update private.rounds set state = jsonb_build_object('grid', p_grid, 'total', t, 'mines', to_jsonb(a[1:p_mines]), 'count', p_mines, 'open', '[]'::jsonb) where user_id = r.user_id and game = 'mines';
  return jsonb_build_object('grid', p_grid, 'mines', p_mines, 'open', '[]'::jsonb, 'balance', (select balance from public.profiles where id = r.user_id));
end $$;

create function private.mines_finish(r private.rounds, won boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k int := jsonb_array_length(r.state->'open'); m numeric := 0; pay numeric := 0; bal numeric;
begin
  if won then m := private.mines_mult(k, (r.state->>'total')::int, (r.state->>'count')::int, ((select config from public.games where slug = 'mines')->>'rtp')::numeric); pay := private.r2(r.bet * m); end if;
  bal := private.close_round(r, m, pay, r.state);
  return jsonb_build_object('over', true, 'win', won, 'open', r.state->'open', 'mine_positions', r.state->'mines', 'multiplier', m, 'payout', pay, 'balance', bal);
end $$;

create function public.mines_pick(p_cell int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds := private.get_round('mines'); t int := (r.state->>'total')::int; m int := (r.state->>'count')::int; k int;
begin
  if p_cell is null or p_cell not between 0 and t - 1 then perform private.fail('Invalid tile.'); end if;
  if r.state->'open' @> to_jsonb(p_cell) then perform private.fail('Tile already open.'); end if;
  if r.state->'mines' @> to_jsonb(p_cell) then return private.mines_finish(r, false) || jsonb_build_object('hit', p_cell); end if;
  r.state := jsonb_set(r.state, '{open}', (r.state->'open') || to_jsonb(p_cell)); k := jsonb_array_length(r.state->'open');
  if k = t - m then return private.mines_finish(r, true); end if;
  update private.rounds set state = r.state where user_id = r.user_id and game = 'mines';
  return jsonb_build_object('over', false, 'open', r.state->'open', 'multiplier', private.mines_mult(k, t, m, ((select config from public.games where slug = 'mines')->>'rtp')::numeric));
end $$;

create function public.mines_cashout() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds := private.get_round('mines');
begin
  if jsonb_array_length(r.state->'open') = 0 then perform private.fail('Open a tile first.'); end if;
  return private.mines_finish(r, true);
end $$;

-- ---------- Crossroad ----------
create function private.road_mult(c jsonb, d text, k int) returns numeric language sql immutable set search_path = '' as
$$ select trunc((c->>'rtp')::numeric / power((c->'p'->>d)::numeric, k), 2) $$;

create function public.crossroad_start(p_bet numeric, p_difficulty text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds; c jsonb := (private.game('crossroad')).config;
begin
  if p_difficulty is null or not (c->'p') ? p_difficulty then perform private.fail('Unknown difficulty.'); end if;
  -- The odds are copied into the round so a settings change never alters a game in progress.
  r := private.open_round('crossroad', p_bet, jsonb_build_object('difficulty', p_difficulty, 'lane', 0, 'cfg', c));
  return jsonb_build_object('lane', 0, 'difficulty', p_difficulty, 'balance', (select balance from public.profiles where id = r.user_id));
end $$;

create function private.road_finish(r private.rounds, won boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m numeric := 0; pay numeric := 0; bal numeric;
begin
  if won then m := private.road_mult(r.state->'cfg', r.state->>'difficulty', (r.state->>'lane')::int); pay := private.r2(r.bet * m); end if;
  bal := private.close_round(r, m, pay, r.state - 'cfg');
  return jsonb_build_object('over', true, 'win', won, 'lane', (r.state->>'lane')::int, 'multiplier', m, 'payout', pay, 'balance', bal);
end $$;

create function public.crossroad_step() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds := private.get_round('crossroad'); c jsonb := r.state->'cfg'; d text := r.state->>'difficulty'; k int := (r.state->>'lane')::int + 1; safe boolean;
begin
  safe := private.rnd(r.server_seed, r.client_seed, r.nonce, k) < (c->'p'->>d)::numeric;
  r.state := jsonb_set(r.state, '{lane}', to_jsonb(k));
  if not safe then return private.road_finish(r, false); end if;
  if k >= (c->>'lanes')::int then return private.road_finish(r, true); end if;
  update private.rounds set state = r.state where user_id = r.user_id and game = 'crossroad';
  return jsonb_build_object('over', false, 'lane', k, 'multiplier', private.road_mult(c, d, k));
end $$;

create function public.crossroad_cashout() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds := private.get_round('crossroad');
begin
  if (r.state->>'lane')::int = 0 then perform private.fail('Cross a lane first.'); end if;
  return private.road_finish(r, true);
end $$;

-- ---------- Crash: one round per player. The multiplier comes from the server clock. ----------
create function private.crash_resolve(r private.rounds, cash boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare cp numeric := (r.state->>'cp')::numeric; rate numeric := (r.state->>'rate')::numeric; au numeric := (r.state->>'auto')::numeric;
  secs numeric := greatest(0, extract(epoch from clock_timestamp() - r.started_at)); m numeric; won numeric := 0; pay numeric; bal numeric;
begin
  m := exp(least(rate * secs, 20));
  if au is not null and au <= cp and m >= au then won := au;
  elsif m >= cp then won := 0;
  elsif cash then won := trunc(m, 2);
  else return jsonb_build_object('over', false, 'multiplier', trunc(m, 2), 'started_at', r.started_at, 'bet', r.bet); end if;
  pay := private.r2(r.bet * won);
  bal := private.close_round(r, won, pay, jsonb_build_object('crash', cp, 'auto', au));
  return jsonb_build_object('over', true, 'win', won > 0, 'crash', cp, 'multiplier', won, 'payout', pay, 'balance', bal);
end $$;

create function public.crash_start(p_bet numeric, p_auto numeric default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds; c jsonb := (private.game('crash')).config;
begin
  if p_auto is not null and (p_auto = 'NaN'::numeric or p_auto < 1.01 or p_auto > (c->>'max')::numeric or p_auto <> trunc(p_auto, 2)) then perform private.fail('Auto cash-out must be from 1.01 to ' || (c->>'max')); end if;
  perform private.lock_me();
  select * into r from private.rounds where user_id = auth.uid() and game = 'crash';
  if found and not (private.crash_resolve(r, false)->>'over')::boolean then perform private.fail('Finish your current game first.'); end if;
  r := private.open_round('crash', p_bet, '{}');
  update private.rounds set started_at = clock_timestamp(), state = jsonb_build_object('auto', p_auto, 'rate', c->'rate',
    'cp', private.bust(private.rnd(r.server_seed, r.client_seed, r.nonce, 0), (c->>'rtp')::numeric, (c->>'max')::numeric)) where user_id = r.user_id and game = 'crash' returning * into r;
  return jsonb_build_object('started_at', r.started_at, 'rate', c->'rate', 'auto', p_auto, 'balance', (select balance from public.profiles where id = r.user_id));
end $$;
create function public.crash_state() returns jsonb language plpgsql security definer set search_path = '' as
$$ begin return private.crash_resolve(private.get_round('crash'), false); end $$;
create function public.crash_cashout() returns jsonb language plpgsql security definer set search_path = '' as
$$ begin return private.crash_resolve(private.get_round('crash'), true); end $$;

-- ---------- Blackjack: cards are {r:1..13, s:0..3}; suits are spade, heart, diamond, club ----------
create function private.bj_val(h jsonb) returns int language sql immutable set search_path = '' as $$
  select case when t + 10 <= 21 and ace then t + 10 else t end from
  (select sum(least((c->>'r')::int, 10))::int t, bool_or((c->>'r')::int = 1) ace from jsonb_array_elements(h) c) x $$;
create function private.bj_card(r private.rounds, cur int) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('r', 1 + floor(u * 13)::int, 's', floor(u * 52)::int % 4) from (select private.rnd(r.server_seed, r.client_seed, r.nonce, cur) u) x $$;

create function private.bj_pair(a jsonb, b jsonb) returns int language sql immutable set search_path = '' as $$
  select case when a->'r' <> b->'r' then 0 when a->'s' = b->'s' then 25 when ((a->>'s')::int in (1, 2)) = ((b->>'s')::int in (1, 2)) then 12 else 6 end $$;
create function private.bj_21_3(a jsonb, b jsonb, c jsonb) returns int language plpgsql immutable set search_path = '' as $$
declare s int[] := array(select (x->>'r')::int from unnest(array[a, b, c]) x order by 1); f boolean := a->'s' = b->'s' and b->'s' = c->'s'; tr boolean; st boolean;
begin
  tr := s[1] = s[3]; st := (s[2] = s[1] + 1 and s[3] = s[2] + 1) or s = array[1, 12, 13];
  return case when tr and f then 100 when st and f then 40 when tr then 30 when st then 10 when f then 5 else 0 end;
end $$;

create function private.bj_view(r private.rounds) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('over', false, 'hands', r.state->'hands', 'active', r.state->'active', 'dealer', jsonb_build_array(r.state->'dealer'->0),
    'dealer_total', private.bj_val(jsonb_build_array(r.state->'dealer'->0)), 'side_payout', r.state->'side', 'balance', (select balance from public.profiles where id = r.user_id)) $$;

-- Moves past finished hands; when none are left, plays the dealer and pays out.
create function private.bj_advance(r private.rounds) returns jsonb language plpgsql security definer set search_path = '' as $$
declare st jsonb := r.state; n int := jsonb_array_length(st->'hands'); a int := (st->>'active')::int; h jsonb; dv int; dnat boolean; pv int; res text; back numeric := 0; b numeric; out jsonb := '[]'; bal numeric; side numeric := (st->>'side')::numeric; d jsonb := st->'dealer'; cur int := r.cursor;
begin
  while a < n and ((st->'hands'->a->>'done')::boolean or private.bj_val(st->'hands'->a->'c') >= 21) loop a := a + 1; end loop;
  if a < n then
    r.state := jsonb_set(st, '{active}', to_jsonb(a));
    update private.rounds set state = r.state, cursor = r.cursor, bet = r.bet where user_id = r.user_id and game = 'blackjack';
    return private.bj_view(r);
  end if;
  if exists (select 1 from jsonb_array_elements(st->'hands') x where private.bj_val(x->'c') <= 21) then
    while private.bj_val(d) < 17 loop d := d || jsonb_build_array(private.bj_card(r, cur)); cur := cur + 1; end loop;
  end if;
  dv := private.bj_val(d); dnat := dv = 21 and jsonb_array_length(d) = 2;
  for h in select x from jsonb_array_elements(st->'hands') x loop
    pv := private.bj_val(h->'c'); b := (h->>'bet')::numeric;
    if pv > 21 then res := 'bust'; b := 0;
    elsif pv = 21 and jsonb_array_length(h->'c') = 2 and n = 1 then if dnat then res := 'push'; else res := 'blackjack'; b := b * 2.5; end if;
    elsif dnat then res := 'lose'; b := 0;
    elsif dv > 21 or pv > dv then res := 'win'; b := b * 2;
    elsif pv = dv then res := 'push';
    else res := 'lose'; b := 0; end if;
    b := private.r2(b); back := back + b; out := out || jsonb_build_object('result', res, 'total', pv, 'payout', b);
  end loop;
  -- Side bets were credited at the deal; they count in the history row but are not paid twice.
  delete from private.rounds where user_id = r.user_id and game = 'blackjack';
  bal := private.move(r.user_id, back, 'payout', 'blackjack');
  insert into public.bets(user_id, game, bet, multiplier, payout, details) values (r.user_id, 'blackjack', r.bet, round((back + side) / r.bet, 4), back + side,
    jsonb_build_object('hands', st->'hands', 'dealer', d, 'results', out, 'side', side, 'nonce', r.nonce));
  update public.profiles set xp = xp + r.bet where id = r.user_id;
  return jsonb_build_object('over', true, 'hands', st->'hands', 'dealer', d, 'dealer_total', dv, 'results', out, 'side_payout', side, 'payout', back + side, 'balance', bal);
end $$;

create function public.blackjack_deal(p_table int, p_bet numeric, p_21_3 numeric default 0, p_pairs numeric default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c jsonb := (private.game('blackjack')).config; lim jsonb; r private.rounds; a jsonb; b jsonb; d jsonb; side numeric := 0;
begin
  if p_table is null or p_table not between 1 and 12 then perform private.fail('Unknown table.'); end if;
  lim := c->(case when p_table > 8 then 'whale' else 'std' end);
  perform private.check_bet(p_bet, (lim->>'min')::numeric, (lim->>'max')::numeric);
  p_21_3 := coalesce(p_21_3, 0); p_pairs := coalesce(p_pairs, 0);
  if p_21_3 <> 0 then perform private.check_bet(p_21_3, 0.01, (lim->>'max')::numeric); end if;
  if p_pairs <> 0 then perform private.check_bet(p_pairs, 0.01, (lim->>'max')::numeric); end if;
  r := private.open_round('blackjack', p_bet + p_21_3 + p_pairs, '{}');
  a := private.bj_card(r, 0); b := private.bj_card(r, 1); d := jsonb_build_array(private.bj_card(r, 2), private.bj_card(r, 3)); r.cursor := 4;
  if p_pairs > 0 and private.bj_pair(a, b) > 0 then side := side + p_pairs * (1 + private.bj_pair(a, b)); end if;
  if p_21_3 > 0 and private.bj_21_3(a, b, d->0) > 0 then side := side + p_21_3 * (1 + private.bj_21_3(a, b, d->0)); end if;
  if side > 0 then perform private.move(r.user_id, side, 'payout', 'blackjack side bet'); end if;
  r.state := jsonb_build_object('hands', jsonb_build_array(jsonb_build_object('c', jsonb_build_array(a, b), 'bet', p_bet, 'done', false)), 'dealer', d, 'active', 0, 'side', side);
  return private.bj_advance(r);
end $$;

create function public.blackjack_action(p_action text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.rounds := private.get_round('blackjack'); i int := (r.state->>'active')::int; h jsonb := r.state->'hands'->i; b numeric := (h->>'bet')::numeric; c jsonb := h->'c'; h2 jsonb;
begin
  if p_action = 'hit' then c := c || jsonb_build_array(private.bj_card(r, r.cursor)); r.cursor := r.cursor + 1; h := jsonb_set(h, '{c}', c);
  elsif p_action = 'stand' then h := jsonb_set(h, '{done}', 'true');
  elsif p_action = 'double' then
    if jsonb_array_length(c) <> 2 then perform private.fail('You can only double on two cards.'); end if;
    perform private.move(r.user_id, -b, 'bet', 'blackjack'); r.bet := r.bet + b;
    c := c || jsonb_build_array(private.bj_card(r, r.cursor)); r.cursor := r.cursor + 1;
    h := jsonb_build_object('c', c, 'bet', b * 2, 'done', true);
  elsif p_action = 'split' then
    if jsonb_array_length(r.state->'hands') <> 1 or jsonb_array_length(c) <> 2 or least((c->0->>'r')::int, 10) <> least((c->1->>'r')::int, 10) then perform private.fail('You cannot split this hand.'); end if;
    perform private.move(r.user_id, -b, 'bet', 'blackjack'); r.bet := r.bet + b;
    h2 := jsonb_build_object('c', jsonb_build_array(c->1, private.bj_card(r, r.cursor + 1)), 'bet', b, 'done', false);
    h := jsonb_build_object('c', jsonb_build_array(c->0, private.bj_card(r, r.cursor)), 'bet', b, 'done', false); r.cursor := r.cursor + 2;
    r.state := jsonb_set(r.state, '{hands}', (r.state->'hands') || jsonb_build_array(h2));
  else perform private.fail('Unknown action.'); end if;
  r.state := jsonb_set(r.state, array['hands', i::text], h);
  return private.bj_advance(r);
end $$;

-- ---------- Dice duels: real players can join, and the creator can fill seats with bots ----------
create table public.duels (
  id uuid primary key default gen_random_uuid(), creator uuid not null references public.profiles(id) on delete cascade,
  bet numeric(20,2) not null, seats int not null check (seats between 2 and 4), pot numeric(20,2) not null,
  status text not null default 'open' check (status in ('open','done','cancelled')),
  seed_hash text not null, seed text, winner_seat int, created_at timestamptz not null default now(), finished_at timestamptz);
create index duels_open_idx on public.duels (status, created_at desc);
create index duels_creator_idx on public.duels (creator);
create table public.duel_players (
  duel_id uuid not null references public.duels(id) on delete cascade, seat int not null,
  user_id uuid references public.profiles(id) on delete set null, name text not null, roll int, is_bot boolean not null default false, primary key (duel_id, seat));
create unique index duel_players_user_key on public.duel_players (duel_id, user_id);
create index duel_players_user_idx on public.duel_players (user_id);
create table private.duel_seeds (duel_id uuid primary key references public.duels(id) on delete cascade, seed text not null);
alter table public.duels enable row level security; alter table public.duel_players enable row level security; alter table private.duel_seeds enable row level security;
revoke all on public.duels, public.duel_players from anon, authenticated;
-- Column grants: everyone can watch duels, but account ids stay private.
grant select (id, bet, seats, pot, status, seed_hash, seed, winner_seat, created_at, finished_at) on public.duels to anon, authenticated;
grant select (duel_id, seat, name, roll, is_bot) on public.duel_players to anon, authenticated;
create policy "public read" on public.duels for select to anon, authenticated using (true);
create policy "public read" on public.duel_players for select to anon, authenticated using (true);

create function public.duel_create(p_bet numeric, p_seats int) returns uuid language plpgsql security definer set search_path = '' as $$
declare p public.profiles := private.lock_me(); g public.games := private.game('duels'); d uuid; s text := private.new_seed();
begin
  perform private.check_bet(p_bet, g.min_bet, g.max_bet);
  if p_seats is null or p_seats not between 2 and 4 then perform private.fail('Choose 2 to 4 players.'); end if;
  if (select count(*) from public.duels where creator = p.id and status = 'open') >= 5 then perform private.fail('You already have 5 open duels.'); end if;
  perform private.move(p.id, -p_bet, 'bet', 'duels');
  insert into public.duels(creator, bet, seats, pot, seed_hash) values (p.id, p_bet, p_seats, private.r2(p_bet * p_seats * (g.config->>'rtp')::numeric), private.seed_hash(s)) returning id into d;
  insert into private.duel_seeds values (d, s);
  insert into public.duel_players(duel_id, seat, user_id, name) values (d, 0, p.id, p.name);
  return d;
end $$;

create function private.duel_add(p_duel uuid, bot boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.profiles; d public.duels; taken int; s text; rolls int[]; try int := 0; w int; x record;
begin
  -- Lock the duel first, then accounts in id order, so two joins can never deadlock.
  select * into d from public.duels where id = p_duel for update;
  if not found or d.status <> 'open' then perform private.fail('This duel is no longer open.'); end if;
  perform 1 from public.profiles where id = auth.uid() or id in (select user_id from public.duel_players where duel_id = d.id) order by id for update;
  p := private.lock_me(); perform private.game('duels');
  select count(*) into taken from public.duel_players where duel_id = d.id;
  if bot then
    if d.creator <> p.id then perform private.fail('Only the creator can call bots.'); end if;
    insert into public.duel_players(duel_id, seat, name, is_bot) values (d.id, taken, 'Bot ' || taken, true);
  else
    if exists (select 1 from public.duel_players where duel_id = d.id and user_id = p.id) then perform private.fail('You are already in this duel.'); end if;
    perform private.move(p.id, -d.bet, 'bet', 'duels');
    insert into public.duel_players(duel_id, seat, user_id, name) values (d.id, taken, p.id, p.name);
  end if;
  if taken + 1 < d.seats then return jsonb_build_object('status', 'open', 'players', taken + 1); end if;
  select seed into s from private.duel_seeds where duel_id = d.id;
  loop
    rolls := array(select 1 + floor(private.rnd(s, d.id::text, try, g) * 100)::int from generate_series(0, d.seats - 1) g order by g);
    exit when (select count(*) from unnest(rolls) v where v = (select max(v2) from unnest(rolls) v2)) = 1;
    try := try + 1;
  end loop;
  w := array_position(rolls, (select max(v) from unnest(rolls) v)) - 1;
  update public.duel_players set roll = rolls[seat + 1] where duel_id = d.id;
  update public.duels set status = 'done', winner_seat = w, seed = s, finished_at = now() where id = d.id;
  for x in select * from public.duel_players where duel_id = d.id and user_id is not null order by user_id loop
    perform private.settle(x.user_id, 'duels', d.bet, case when x.seat = w then round(d.pot / d.bet, 4) else 0 end, case when x.seat = w then d.pot else 0 end, jsonb_build_object('duel', d.id, 'roll', x.roll));
  end loop;
  return jsonb_build_object('status', 'done', 'rolls', to_jsonb(rolls), 'winner_seat', w, 'pot', d.pot, 'balance', (select balance from public.profiles where id = p.id));
end $$;
create function public.duel_join(p_duel uuid) returns jsonb language plpgsql security definer set search_path = '' as $$ begin return private.duel_add(p_duel, false); end $$;
create function public.duel_call_bot(p_duel uuid) returns jsonb language plpgsql security definer set search_path = '' as $$ begin return private.duel_add(p_duel, true); end $$;
create function public.duel_cancel(p_duel uuid) returns numeric language plpgsql security definer set search_path = '' as $$
declare p public.profiles; d public.duels;
begin
  select * into d from public.duels where id = p_duel for update;
  p := private.lock_me();
  if d.id is null or d.creator <> p.id or d.status <> 'open' then perform private.fail('You cannot cancel this duel.'); end if;
  if (select count(*) from public.duel_players where duel_id = d.id) > 1 then perform private.fail('Someone already joined.'); end if;
  update public.duels set status = 'cancelled', finished_at = now() where id = d.id;
  return private.move(p.id, d.bet, 'refund', 'duels');
end $$;

-- Games the player left open, without the hidden parts, so the page can resume after a refresh.
create function public.active_rounds() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(r.game, case r.game when 'blackjack' then private.bj_view(r)
    when 'mines' then jsonb_build_object('bet', r.bet, 'grid', r.state->'grid', 'mines', r.state->'count', 'open', r.state->'open')
    when 'crossroad' then jsonb_build_object('bet', r.bet, 'difficulty', r.state->'difficulty', 'lane', r.state->'lane')
    when 'crash' then jsonb_build_object('bet', r.bet, 'started_at', r.started_at, 'auto', r.state->'auto', 'rate', r.state->'rate') end), '{}')
  from private.rounds r where r.user_id = auth.uid() $$;

-- ---------- who may call what ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private')
    and not exists (select 1 from pg_depend x where x.objid = p.oid and x.deptype = 'e') loop
    if f.nspname = 'private' and f.proname = 'my_rank' then continue; end if;
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
grant execute on function public.leaderboard(int), public.recent_bets() to anon;
