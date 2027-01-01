-- Rollbet: accounts, virtual coin balances, bet history, staff tools.
-- Coins are play money. There is deliberately no deposit, withdrawal or cash-out path.
-- The browser can only read its own rows; every change goes through the functions below.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 20),
  avatar text,
  role text not null default 'user' check (role in ('owner','manager','srmod','mod','helper','user')),
  balance numeric(20,2) not null default 0 check (balance >= 0 and balance < 1e18),
  xp numeric(20,2) not null default 0,
  level int generated always as (floor(sqrt(xp / 2500))::int) stored,
  banned boolean not null default false,
  ban_reason text,
  ban_until timestamptz,
  ref_code text not null unique,
  referred_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index profiles_name_key on public.profiles (lower(name));
create index profiles_referred_by_idx on public.profiles (referred_by);

create table public.games (
  slug text primary key,
  enabled boolean not null default true,
  min_bet numeric(20,2) not null default 0.01 check (min_bet > 0),
  max_bet numeric(20,2) not null default 10000000 check (max_bet >= min_bet),
  config jsonb not null default '{}'
);
insert into public.games(slug, config) values
  ('battles', '{}'), ('cases', '{}'),
  ('crossroad', '{"rtp":0.95,"lanes":10,"p":{"easy":0.9,"medium":0.75,"hard":0.6,"extreme":0.45}}'),
  ('crash', '{"rtp":0.95,"rate":0.12,"max":1000}'),
  ('blackjack', '{"std":{"min":25,"max":15000},"whale":{"min":2500,"max":35000}}'),
  ('mines', '{"rtp":0.9}'),
  ('roll', '{"rtp":0.95,"max":100}'),
  ('duels', '{"rtp":0.95}'),
  ('upgrader', '{"rtp":0.95,"max_chance":95}');

create table public.settings (key text primary key, value jsonb not null);
insert into public.settings values ('start_balance', '500000'), ('announcement', '""');

create table public.items (
  id int primary key, name text not null, price numeric(20,2) not null check (price > 0), art text not null);
create table public.cases (
  id int primary key, name text not null, price numeric(20,2) not null check (price > 0), art text not null,
  enabled boolean not null default true);
create table public.case_drops (
  case_id int not null references public.cases(id) on delete cascade,
  tier int not null, item_id int not null references public.items(id),
  chance numeric(7,4) not null check (chance > 0), value numeric(20,2) not null check (value >= 0),
  primary key (case_id, tier));
create index case_drops_item_idx on public.case_drops (item_id);

create table public.bets (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  game text not null references public.games(slug),
  bet numeric(20,2) not null, multiplier numeric(20,4) not null, payout numeric(20,2) not null,
  profit numeric(20,2) generated always as (payout - bet) stored,
  details jsonb not null default '{}',
  created_at timestamptz not null default now());
create index bets_user_idx on public.bets (user_id, id desc);
create index bets_created_idx on public.bets (created_at desc);
create index bets_game_idx on public.bets (game);

-- Every balance change, in order. sum(amount) for a user always equals their balance.
create table public.ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, amount numeric(20,2) not null, balance_after numeric(20,2) not null,
  note text, created_at timestamptz not null default now());
create index ledger_user_idx on public.ledger (user_id, id desc);

-- Fairness: the hash is shown before play, the seed is revealed when the player rotates it.
create table private.seeds (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  server_seed text not null, client_seed text not null, nonce bigint not null default 0);
create table public.revealed_seeds (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  server_seed text not null, server_hash text not null, client_seed text not null, nonces bigint not null,
  revealed_at timestamptz not null default now());
create index revealed_seeds_user_idx on public.revealed_seeds (user_id);

-- Games in progress. Holds mine positions, the crash point and the dealer's hidden card,
-- so it lives in a schema the browser cannot reach.
create table private.rounds (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game text not null references public.games(slug),
  bet numeric(20,2) not null, server_seed text not null, client_seed text not null, nonce bigint not null,
  cursor int not null default 0, state jsonb not null, started_at timestamptz not null default clock_timestamp(),
  primary key (user_id, game));
create index rounds_game_idx on private.rounds (game);

create table public.promo_codes (
  code text primary key check (code = upper(code)), amount numeric(20,2) not null check (amount > 0),
  max_uses int, uses int not null default 0, expires_at timestamptz);
insert into public.promo_codes(code, amount) values ('WELCOME', 1000);
create table public.promo_redemptions (
  code text references public.promo_codes(code) on delete cascade, user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (code, user_id));
create index promo_redemptions_user_idx on public.promo_redemptions (user_id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references public.profiles(id) on delete set null, target uuid references public.profiles(id) on delete set null,
  action text not null, detail text, created_at timestamptz not null default now());
create index audit_actor_idx on public.audit_log (actor);
create index audit_target_idx on public.audit_log (target);
create table public.player_notes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  author uuid references public.profiles(id) on delete set null, note text not null, created_at timestamptz not null default now());
create index notes_user_idx on public.player_notes (user_id);
create index notes_author_idx on public.player_notes (author);

-- ---------- helpers ----------
create function private.rank_of(r text) returns int language sql immutable set search_path = '' as
$$ select case r when 'owner' then 100 when 'manager' then 80 when 'srmod' then 60 when 'mod' then 40 when 'helper' then 20 else 0 end $$;

create function private.my_rank() returns int language sql stable security definer set search_path = '' as
$$ select coalesce((select private.rank_of(role) from public.profiles
   where id = (select auth.uid()) and not (banned and (ban_until is null or ban_until > now()))), 0) $$;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.my_rank() to authenticated;

create function private.fail(msg text) returns void language plpgsql set search_path = '' as
$$ begin raise exception '%', msg using errcode = 'P0001'; end $$;

create function private.new_seed() returns text language sql volatile set search_path = '' as
$$ select encode(extensions.gen_random_bytes(32), 'hex') $$;
create function private.seed_hash(s text) returns text language sql immutable set search_path = '' as
$$ select encode(extensions.digest(s, 'sha256'), 'hex') $$;

-- Uniform number in [0,1): first 48 bits of HMAC-SHA256(server_seed, client_seed:nonce:cursor).
create function private.rnd(seed text, client text, nonce bigint, cur int) returns numeric language sql immutable set search_path = '' as
$$ select ('x' || lpad(substr(encode(extensions.hmac(client || ':' || nonce || ':' || cur, seed, 'sha256'), 'hex'), 1, 12), 16, '0'))::bit(64)::bigint::numeric / 281474976710656 $$;

-- Locks the caller's account row. All play by one account is therefore one-at-a-time.
create function private.lock_me() returns public.profiles language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
  if auth.uid() is null then perform private.fail('Log in first.'); end if;
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then perform private.fail('Account not found.'); end if;
  if p.banned and p.ban_until is not null and p.ban_until <= now() then
    update public.profiles set banned = false, ban_reason = null, ban_until = null where id = p.id returning * into p;
  end if;
  if p.banned then perform private.fail('Your account is suspended.'); end if;
  return p;
end $$;

create function private.move(uid uuid, amt numeric, k text, n text default null) returns numeric language plpgsql security definer set search_path = '' as $$
declare b numeric;
begin
  update public.profiles set balance = balance + amt where id = uid and balance + amt >= 0 returning balance into b;
  if not found then perform private.fail('Not enough balance.'); end if;
  if amt <> 0 then insert into public.ledger(user_id, kind, amount, balance_after, note) values (uid, k, amt, b, n); end if;
  return b;
end $$;

create function private.game(g text) returns public.games language plpgsql stable security definer set search_path = '' as $$
declare r public.games;
begin
  select * into r from public.games where slug = g;
  if not found or not r.enabled then perform private.fail('This game is currently disabled.'); end if;
  return r;
end $$;

create function private.check_bet(b numeric, lo numeric, hi numeric) returns numeric language plpgsql immutable set search_path = '' as $$
begin
  if b is null or b = 'NaN'::numeric or b = 'Infinity'::numeric or b <= 0 then perform private.fail('Enter a bet amount.'); end if;
  if b <> trunc(b, 2) then perform private.fail('Use at most two decimals.'); end if;
  if b < lo then perform private.fail('Minimum bet is ' || lo); end if;
  if b > hi then perform private.fail('Maximum bet is ' || hi); end if;
  return trunc(b, 2);
end $$;

create function private.next_seed(uid uuid) returns private.seeds language sql volatile security definer set search_path = '' as
$$ update private.seeds set nonce = nonce + 1 where user_id = uid returning * $$;

create function private.settle(uid uuid, g text, b numeric, mult numeric, pay numeric, d jsonb) returns numeric language plpgsql security definer set search_path = '' as $$
declare bal numeric;
begin
  bal := private.move(uid, pay, 'payout', g);
  insert into public.bets(user_id, game, bet, multiplier, payout, details) values (uid, g, b, mult, pay, d);
  update public.profiles set xp = xp + b where id = uid;
  return bal;
end $$;

-- ---------- sign-up ----------
create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare start numeric := (select (value #>> '{}')::numeric from public.settings where key = 'start_balance');
begin
  -- Real names from Google are not copied: names show on public leaderboards. Players pick one with set_name.
  insert into public.profiles(id, name, avatar, ref_code)
  values (new.id, 'Player' || substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 10),
    case when new.raw_user_meta_data->>'avatar_url' ~ '^https://[a-z0-9.-]+\.googleusercontent\.com/[A-Za-z0-9_=/.-]+$' then new.raw_user_meta_data->>'avatar_url' end,
    upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8)));
  insert into private.seeds(user_id, server_seed, client_seed) values (new.id, private.new_seed(), substr(private.new_seed(), 1, 16));
  perform private.move(new.id, start, 'signup', 'Starting balance');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

-- ---------- player functions ----------
create function public.set_name(new_name text) returns text language plpgsql security definer set search_path = '' as $$
declare p public.profiles := private.lock_me();
begin
  if new_name is null or new_name !~ '^[A-Za-z0-9_]{3,20}$' then perform private.fail('Use 3 to 20 letters, numbers or underscores.'); end if;
  begin update public.profiles set name = new_name where id = p.id;
  exception when unique_violation then perform private.fail('That name is taken.'); end;
  return new_name;
end $$;

create function public.redeem_code(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.profiles := private.lock_me(); c public.promo_codes; bal numeric;
begin
  select * into c from public.promo_codes where code = upper(trim(p_code)) for update;
  if not found or (c.expires_at is not null and c.expires_at <= now()) or (c.max_uses is not null and c.uses >= c.max_uses) then perform private.fail('Invalid code.'); end if;
  insert into public.promo_redemptions(code, user_id) values (c.code, p.id) on conflict do nothing;
  if not found then perform private.fail('Code already used.'); end if;
  update public.promo_codes set uses = uses + 1 where code = c.code;
  bal := private.move(p.id, c.amount, 'code', c.code);
  return jsonb_build_object('amount', c.amount, 'balance', bal);
end $$;

create function public.use_affiliate(p_code text) returns void language plpgsql security definer set search_path = '' as $$
declare p public.profiles := private.lock_me(); r uuid;
begin
  if p.referred_by is not null then perform private.fail('You already used an affiliate code.'); end if;
  select id into r from public.profiles where ref_code = upper(trim(p_code));
  if r is null or r = p.id then perform private.fail('Invalid affiliate code.'); end if;
  update public.profiles set referred_by = r where id = p.id;
end $$;

create function public.leaderboard(p_days int default 7) returns table (place bigint, name text, level int, wagered numeric, bets bigint)
language sql stable security definer set search_path = '' as $$
  select row_number() over (order by sum(b.bet) desc), p.name, p.level, sum(b.bet), count(*)
  from public.bets b join public.profiles p on p.id = b.user_id
  where b.created_at > now() - make_interval(days => least(greatest(coalesce(p_days, 7), 1), 31)) and not p.banned
  group by p.id order by 4 desc limit 50 $$;

create function public.recent_bets() returns table (name text, game text, bet numeric, multiplier numeric, profit numeric, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.name, b.game, b.bet, b.multiplier, b.profit, b.created_at from public.bets b
  join public.profiles p on p.id = b.user_id order by b.id desc limit 30 $$;

create function public.fair_state() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('server_hash', private.seed_hash(server_seed), 'client_seed', client_seed, 'nonce', nonce)
  from private.seeds where user_id = auth.uid() $$;

create function public.fair_rotate(p_client_seed text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.profiles := private.lock_me(); s private.seeds;
begin
  if exists (select 1 from private.rounds where user_id = p.id) then perform private.fail('Finish your open games first.'); end if;
  if p_client_seed is not null and p_client_seed !~ '^[A-Za-z0-9_-]{1,64}$' then perform private.fail('Use 1 to 64 letters, numbers, dashes or underscores.'); end if;
  select * into s from private.seeds where user_id = p.id;
  insert into public.revealed_seeds(user_id, server_seed, server_hash, client_seed, nonces)
    values (p.id, s.server_seed, private.seed_hash(s.server_seed), s.client_seed, s.nonce);
  update private.seeds set server_seed = private.new_seed(), client_seed = coalesce(p_client_seed, s.client_seed), nonce = 0 where user_id = p.id;
  return public.fair_state() || jsonb_build_object('revealed_seed', s.server_seed);
end $$;

-- ---------- staff functions (limits match the site's admin panel) ----------
create function private.staff(need int, t uuid default null) returns public.profiles language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.lock_me(); r int;
begin
  if private.rank_of(me.role) < need then perform private.fail('You do not have permission to do that.'); end if;
  if t is not null then
    if t = me.id then perform private.fail('You cannot do that to your own account.'); end if;
    select private.rank_of(role) into r from public.profiles where id = t for update;
    if r is null then perform private.fail('Player not found.'); end if;
    if r >= private.rank_of(me.role) then perform private.fail('That account has the same or a higher role.'); end if;
  end if;
  return me;
end $$;

create function private.audit(a uuid, act text, t uuid, d text) returns void language sql security definer set search_path = '' as
$$ insert into public.audit_log(actor, action, target, detail) values (a, act, t, d) $$;

create function public.admin_adjust_balance(p_user uuid, p_amount numeric, p_reason text) returns numeric language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(60, p_user); lim numeric; bal numeric;
begin
  lim := case me.role when 'srmod' then 100000 when 'manager' then 5000000 else 1e12 end;
  if p_amount is null or p_amount = 'NaN'::numeric or p_amount = 0 or p_amount <> trunc(p_amount, 2) then perform private.fail('Enter an amount.'); end if;
  if abs(p_amount) > lim then perform private.fail('Your limit per change is ' || lim); end if;
  bal := private.move(p_user, p_amount, 'admin', left(p_reason, 200));
  perform private.audit(me.id, 'player.balance', p_user, p_amount || ' ' || coalesce(left(p_reason, 200), ''));
  return bal;
end $$;

create function public.admin_ban(p_user uuid, p_reason text, p_until timestamptz default null) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(case when p_until is null then 60 else 40 end, p_user); mx interval;
begin
  mx := case me.role when 'mod' then interval '1 day' when 'srmod' then interval '7 days' when 'manager' then interval '30 days' end;
  if p_until is not null and (p_until <= now() or (mx is not null and p_until > now() + mx)) then perform private.fail('That timeout is not allowed for your role.'); end if;
  update public.profiles set banned = true, ban_reason = left(p_reason, 200), ban_until = p_until where id = p_user;
  perform private.audit(me.id, case when p_until is null then 'player.ban' else 'player.timeout' end, p_user, left(p_reason, 200));
end $$;

create function public.admin_unban(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(60, p_user);
begin
  update public.profiles set banned = false, ban_reason = null, ban_until = null where id = p_user;
  perform private.audit(me.id, 'player.unban', p_user, null);
end $$;

create function public.admin_set_role(p_user uuid, p_role text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(80, p_user);
begin
  if p_role is null or p_role not in ('owner','manager','srmod','mod','helper','user') then perform private.fail('Unknown role.'); end if;
  if private.rank_of(p_role) >= private.rank_of(me.role) then perform private.fail('You can only give roles below your own.'); end if;
  update public.profiles set role = p_role where id = p_user;
  perform private.audit(me.id, 'role.set', p_user, p_role);
end $$;

create function public.admin_note(p_user uuid, p_note text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(20);
begin
  if coalesce(trim(p_note), '') = '' then perform private.fail('Write a note first.'); end if;
  insert into public.player_notes(user_id, author, note) values (p_user, me.id, left(p_note, 1000));
  perform private.audit(me.id, 'player.note', p_user, left(p_note, 80));
end $$;

create function public.admin_toggle_game(p_game text, p_enabled boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(80);
begin
  update public.games set enabled = p_enabled where slug = p_game;
  if not found then perform private.fail('Unknown game.'); end if;
  perform private.audit(me.id, 'config.games', null, p_game || ' ' || p_enabled);
end $$;

create function public.admin_set_announcement(p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.staff(80);
begin
  update public.settings set value = to_jsonb(left(coalesce(p_text, ''), 300)) where key = 'announcement';
  perform private.audit(me.id, 'config.announce', null, left(p_text, 300));
end $$;

-- ---------- access rules ----------
do $$ declare t text; begin
  foreach t in array array['profiles','games','settings','items','cases','case_drops','bets','ledger','revealed_seeds','promo_codes','promo_redemptions','audit_log','player_notes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['games','settings','items','cases','case_drops'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
alter table private.seeds enable row level security;
alter table private.rounds enable row level security;
grant select on public.profiles, public.bets, public.ledger, public.revealed_seeds, public.promo_redemptions, public.audit_log, public.player_notes to authenticated;
create policy "own or staff" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.my_rank()) >= 20);
create policy "own or staff" on public.bets for select to authenticated using (user_id = (select auth.uid()) or (select private.my_rank()) >= 40);
create policy "own or staff" on public.ledger for select to authenticated using (user_id = (select auth.uid()) or (select private.my_rank()) >= 80);
create policy "own" on public.revealed_seeds for select to authenticated using (user_id = (select auth.uid()));
create policy "own" on public.promo_redemptions for select to authenticated using (user_id = (select auth.uid()));
create policy "staff" on public.audit_log for select to authenticated using ((select private.my_rank()) >= 80);
create policy "staff" on public.player_notes for select to authenticated using ((select private.my_rank()) >= 20);
