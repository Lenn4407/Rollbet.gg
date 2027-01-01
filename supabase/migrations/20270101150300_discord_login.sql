-- Login is Discord only. New players start with their Discord username when it is free and fits the name rules.
create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare start numeric := (select (value #>> '{}')::numeric from public.settings where key = 'start_balance');
  m jsonb := coalesce(new.raw_user_meta_data, '{}'); nm text := regexp_replace(split_part(coalesce(m->>'full_name', m->>'name', ''), '#', 1), '[^A-Za-z0-9_]', '', 'g');
  pic text := case when m->>'avatar_url' ~ '^https://cdn\.discordapp\.com/[A-Za-z0-9_/.-]+$' then m->>'avatar_url' end;
begin
  if nm !~ '^[A-Za-z0-9_]{3,20}$' then nm := null; end if;
  insert into public.profiles(id, name, avatar, ref_code)
    values (new.id, coalesce(nm, 'Player' || substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 10)), pic, upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8)))
    on conflict do nothing;
  if not found then
    insert into public.profiles(id, name, avatar, ref_code)
      values (new.id, 'Player' || substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 10), pic, upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8)));
  end if;
  insert into private.seeds(user_id, server_seed, client_seed) values (new.id, private.new_seed(), substr(private.new_seed(), 1, 16));
  perform private.move(new.id, start, 'signup', 'Starting balance');
  return new;
end $$;
