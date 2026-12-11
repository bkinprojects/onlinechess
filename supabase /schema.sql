-- Minimal Supabase backend for 4-letter room-code online chess
-- Security model: single table with direct access revoked from anon/authenticated;
-- all reads and writes go through SECURITY DEFINER RPC functions.

create table if not exists public.chess_rooms (
  code text primary key,
  host_id text not null,
  guest_id text,
  host_color text not null check (host_color in ('w', 'b')),
  time_ms int not null default 0 check (time_ms >= 0),
  inc_ms int not null default 0 check (inc_ms >= 0),
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  turn text not null default 'w' check (turn in ('w', 'b')),
  white_ms int not null default 0 check (white_ms >= 0),
  black_ms int not null default 0 check (black_ms >= 0),
  last_move_at timestamptz,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'done')),
  result text,
  draw_offer_by text,
  rematch_by text,
  ver int not null default 1,
  updated_at timestamptz not null default now()
);

create index if not exists idx_chess_rooms_updated_at on public.chess_rooms (updated_at);

alter table public.chess_rooms enable row level security;

revoke all on table public.chess_rooms from public, anon, authenticated;

-- 1. create_room: generates a unique 4-letter consonant code, cleans up rooms > 3h old
create or replace function public.create_room(
  p_player_id text,
  p_color text default 'random',
  p_time_ms int default 300000,
  p_inc_ms int default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_chars constant text := 'BCDFGHJKLMNPQRSTVWXZ';
  v_code text;
  v_host_color text;
  v_time_ms int := greatest(0, coalesce(p_time_ms, 0));
  v_inc_ms int := greatest(0, coalesce(p_inc_ms, 0));
  v_row public.chess_rooms;
  v_try int := 0;
begin
  if p_player_id is null or length(trim(p_player_id)) < 4 then
    raise exception 'INVALID_PLAYER_ID';
  end if;

  -- Clean up stale rooms older than 3 hours
  delete from public.chess_rooms
  where updated_at < now() - interval '3 hours';

  if p_color = 'w' then
    v_host_color := 'w';
  elsif p_color = 'b' then
    v_host_color := 'b';
  else
    v_host_color := case when random() < 0.5 then 'w' else 'b' end;
  end if;

  loop
    v_try := v_try + 1;
    if v_try > 40 then
      raise exception 'CODE_GENERATION_FAILED';
    end if;

    v_code :=
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1) ||
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1) ||
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1) ||
      substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);

    begin
      insert into public.chess_rooms (
        code, host_id, host_color, time_ms, inc_ms,
        white_ms, black_ms, status, ver, updated_at
      ) values (
        v_code, p_player_id, v_host_color, v_time_ms, v_inc_ms,
        v_time_ms, v_time_ms, 'waiting', 1, now()
      )
      returning * into v_row;
      exit;
    exception when unique_violation then
      -- Retry with another code
    end;
  end loop;

  return to_jsonb(v_row) || jsonb_build_object('now', now());
end;
$$;

-- 2. join_room: assigns guest seat, starts the game, increments ver
create or replace function public.join_room(
  p_player_id text,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_row public.chess_rooms;
begin
  if p_player_id is null or length(trim(p_player_id)) < 4 then
    raise exception 'INVALID_PLAYER_ID';
  end if;

  select * into v_row
  from public.chess_rooms
  where code = v_code
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  -- Allow host or guest to rejoin their existing room
  if v_row.host_id = p_player_id or v_row.guest_id = p_player_id then
    return to_jsonb(v_row) || jsonb_build_object('now', now());
  end if;

  if v_row.guest_id is not null or v_row.status <> 'waiting' then
    raise exception 'ROOM_FULL';
  end if;

  update public.chess_rooms
  set
    guest_id = p_player_id,
    status = 'playing',
    last_move_at = now(),
    ver = ver + 1,
    updated_at = now()
  where code = v_code
  returning * into v_row;

  return to_jsonb(v_row) || jsonb_build_object('now', now());
end;
$$;

-- 3. poll_room: lightweight version-checked polling
create or replace function public.poll_room(
  p_player_id text,
  p_code text,
  p_ver int
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_row public.chess_rooms;
begin
  select * into v_row
  from public.chess_rooms
  where code = v_code;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_row.host_id <> p_player_id and coalesce(v_row.guest_id, '') <> p_player_id then
    raise exception 'NOT_IN_ROOM';
  end if;

  if v_row.ver = p_ver then
    return jsonb_build_object('same', true, 'now', now());
  end if;

  return to_jsonb(v_row) || jsonb_build_object('same', false, 'now', now());
end;
$$;

-- 4. make_move: validates turn, updates clocks with increment, clears draw offer, increments ver
create or replace function public.make_move(
  p_player_id text,
  p_code text,
  p_fen text,
  p_pgn text,
  p_turn text,
  p_status text,
  p_result text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_row public.chess_rooms;
  v_my_color text;
  v_elapsed int := 0;
  v_white_ms int;
  v_black_ms int;
  v_next_status text;
  v_next_result text;
begin
  select * into v_row
  from public.chess_rooms
  where code = v_code
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_row.status <> 'playing' then
    raise exception 'GAME_NOT_ACTIVE';
  end if;

  if v_row.host_id = p_player_id then
    v_my_color := v_row.host_color;
  elsif v_row.guest_id = p_player_id then
    v_my_color := case when v_row.host_color = 'w' then 'b' else 'w' end;
  else
    raise exception 'NOT_IN_ROOM';
  end if;

  if v_my_color <> v_row.turn then
    raise exception 'NOT_YOUR_TURN';
  end if;

  if p_turn not in ('w', 'b') then
    raise exception 'INVALID_TURN';
  end if;

  v_white_ms := v_row.white_ms;
  v_black_ms := v_row.black_ms;
  v_next_status := case when p_status = 'done' then 'done' else 'playing' end;
  v_next_result := case when v_next_status = 'done' then p_result else null end;

  -- Deduct elapsed clock time if timed
  if v_row.time_ms > 0 then
    -- Start ticking once the first move has been played (or from join if already moved)
    if v_row.last_move_at is not null and v_row.pgn <> '' then
      v_elapsed := greatest(0, floor(extract(epoch from (now() - v_row.last_move_at)) * 1000)::int);
    end if;

    if v_my_color = 'w' then
      v_white_ms := greatest(0, v_white_ms - v_elapsed);
      if v_white_ms = 0 then
        update public.chess_rooms
        set
          white_ms = 0,
          status = 'done',
          result = '0-1 · White ran out of time',
          draw_offer_by = null,
          ver = ver + 1,
          updated_at = now()
        where code = v_code
        returning * into v_row;
        return to_jsonb(v_row) || jsonb_build_object('now', now());
      end if;
      if v_next_status = 'playing' then
        v_white_ms := v_white_ms + v_row.inc_ms;
      end if;
    else
      v_black_ms := greatest(0, v_black_ms - v_elapsed);
      if v_black_ms = 0 then
        update public.chess_rooms
        set
          black_ms = 0,
          status = 'done',
          result = '1-0 · Black ran out of time',
          draw_offer_by = null,
          ver = ver + 1,
          updated_at = now()
        where code = v_code
        returning * into v_row;
        return to_jsonb(v_row) || jsonb_build_object('now', now());
      end if;
      if v_next_status = 'playing' then
        v_black_ms := v_black_ms + v_row.inc_ms;
      end if;
    end if;
  end if;

  update public.chess_rooms
  set
    fen = p_fen,
    pgn = coalesce(p_pgn, ''),
    turn = p_turn,
    white_ms = v_white_ms,
    black_ms = v_black_ms,
    last_move_at = now(),
    status = v_next_status,
    result = v_next_result,
    draw_offer_by = null,
    ver = ver + 1,
    updated_at = now()
  where code = v_code
  returning * into v_row;

  return to_jsonb(v_row) || jsonb_build_object('now', now());
end;
$$;

-- 5. room_action: resign, offer_draw, accept_draw, decline_draw, claim_timeout, rematch
create or replace function public.room_action(
  p_player_id text,
  p_code text,
  p_action text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  v_row public.chess_rooms;
  v_my_color text;
  v_elapsed int := 0;
begin
  select * into v_row
  from public.chess_rooms
  where code = v_code
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_row.host_id = p_player_id then
    v_my_color := v_row.host_color;
  elsif v_row.guest_id = p_player_id then
    v_my_color := case when v_row.host_color = 'w' then 'b' else 'w' end;
  else
    raise exception 'NOT_IN_ROOM';
  end if;

  if p_action = 'resign' then
    if v_row.status = 'playing' then
      update public.chess_rooms
      set
        status = 'done',
        result = case when v_my_color = 'w' then '0-1 · White resigned' else '1-0 · Black resigned' end,
        draw_offer_by = null,
        ver = ver + 1,
        updated_at = now()
      where code = v_code
      returning * into v_row;
    end if;

  elsif p_action = 'offer_draw' then
    if v_row.status = 'playing' and v_row.draw_offer_by is null then
      update public.chess_rooms
      set
        draw_offer_by = p_player_id,
        ver = ver + 1,
        updated_at = now()
      where code = v_code
      returning * into v_row;
    end if;

  elsif p_action = 'accept_draw' then
    if v_row.status = 'playing' and v_row.draw_offer_by is not null and v_row.draw_offer_by <> p_player_id then
      update public.chess_rooms
      set
        status = 'done',
        result = '½-½ · Draw by agreement',
        draw_offer_by = null,
        ver = ver + 1,
        updated_at = now()
      where code = v_code
      returning * into v_row;
    end if;

  elsif p_action = 'decline_draw' then
    if v_row.status = 'playing' and v_row.draw_offer_by is not null then
      update public.chess_rooms
      set
        draw_offer_by = null,
        ver = ver + 1,
        updated_at = now()
      where code = v_code
      returning * into v_row;
    end if;

  elsif p_action = 'claim_timeout' then
    if v_row.status = 'playing' and v_row.time_ms > 0 and v_row.pgn <> '' and v_row.last_move_at is not null then
      v_elapsed := greatest(0, floor(extract(epoch from (now() - v_row.last_move_at)) * 1000)::int);
      if v_row.turn = 'w' and (v_row.white_ms - v_elapsed) <= 0 then
        update public.chess_rooms
        set
          white_ms = 0,
          status = 'done',
          result = '0-1 · White ran out of time',
          draw_offer_by = null,
          ver = ver + 1,
          updated_at = now()
        where code = v_code
        returning * into v_row;
      elsif v_row.turn = 'b' and (v_row.black_ms - v_elapsed) <= 0 then
        update public.chess_rooms
        set
          black_ms = 0,
          status = 'done',
          result = '1-0 · Black ran out of time',
          draw_offer_by = null,
          ver = ver + 1,
          updated_at = now()
        where code = v_code
        returning * into v_row;
      end if;
    end if;

  elsif p_action = 'rematch' then
    if v_row.status = 'done' then
      if v_row.rematch_by is null then
        update public.chess_rooms
        set
          rematch_by = p_player_id,
          ver = ver + 1,
          updated_at = now()
        where code = v_code
        returning * into v_row;
      elsif v_row.rematch_by <> p_player_id then
        update public.chess_rooms
        set
          host_color = case when host_color = 'w' then 'b' else 'w' end,
          fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          pgn = '',
          turn = 'w',
          white_ms = time_ms,
          black_ms = time_ms,
          last_move_at = now(),
          status = 'playing',
          result = null,
          draw_offer_by = null,
          rematch_by = null,
          ver = ver + 1,
          updated_at = now()
        where code = v_code
        returning * into v_row;
      end if;
    end if;

  else
    raise exception 'INVALID_ACTION';
  end if;

  return to_jsonb(v_row) || jsonb_build_object('now', now());
end;
$$;

grant execute on function public.create_room(text, text, int, int) to anon, authenticated;
grant execute on function public.join_room(text, text) to anon, authenticated;
grant execute on function public.poll_room(text, text, int) to anon, authenticated;
grant execute on function public.make_move(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.room_action(text, text, text) to anon, authenticated;
