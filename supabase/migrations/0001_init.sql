-- Tables live in a schema the web API cannot see. The app only calls the functions at the bottom.
create schema if not exists app;
revoke all on schema app from public;

create table app.rooms (
  slug text primary key, name text not null, meets text not null, capacity int not null default 8,
  position int not null, current_story uuid, started_at timestamptz, told int not null default 0
);
create table app.cards (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  role text not null default 'member' check (role in ('member','helper','clinician')),
  room text references app.rooms(slug), face text, blocked boolean not null default false,
  unique (room, face)
);
create table app.sessions (
  token_hash text primary key, card uuid not null references app.cards(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '6 hours'
);
create table app.stories (
  id uuid primary key default gen_random_uuid(),
  card uuid not null unique references app.cards(id) on delete cascade,
  room text not null references app.rooms(slug),
  raw text, audio text, mime text, clean text,
  status text not null default 'waiting' check (status in ('waiting','unclear','review','ready','telling')),
  alerted boolean not null default false, created_at timestamptz not null default now()
);
create table app.signals (
  story uuid references app.stories(id) on delete cascade, card uuid references app.cards(id) on delete cascade,
  kind text not null check (kind in ('hear','me','strength')), primary key (story, card)
);
create table app.answers (
  id uuid primary key default gen_random_uuid(), story uuid not null references app.stories(id) on delete cascade,
  card uuid not null references app.cards(id) on delete cascade, body text not null, ok boolean not null default false,
  created_at timestamptz not null default now()
);
create table app.help (
  id uuid primary key default gen_random_uuid(), card uuid not null references app.cards(id) on delete cascade,
  from_clinician boolean not null, body text not null, created_at timestamptz not null default now()
);
create table app.failures (at timestamptz not null default now());

alter table app.rooms enable row level security;   alter table app.cards enable row level security;
alter table app.sessions enable row level security; alter table app.stories enable row level security;
alter table app.signals enable row level security;  alter table app.answers enable row level security;
alter table app.help enable row level security;     alter table app.failures enable row level security;

insert into app.rooms (slug, name, meets, position) values
  ('job', 'I lost my job', 'Thursdays, 20:00', 1), ('mother', 'I’m a new mother', 'Tuesdays, 14:00', 2),
  ('bills', 'I carry my family’s bills', 'Sundays, 19:00', 3), ('grief', 'Someone I love died', 'Wednesdays, 20:00', 4);

create function app.hash(t text) returns text language sql immutable set search_path = '' as
$$ select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(t, 'UTF8')), 'hex') $$;

-- Who holds this session? Raises when nobody does, or when the role is wrong.
create function app.who(p_token text, p_role text default null) returns app.cards
language plpgsql security definer set search_path = '' as $$
declare c app.cards;
begin
  select k.* into c from app.sessions s join app.cards k on k.id = s.card
   where s.token_hash = app.hash(p_token) and s.expires_at > now() and not k.blocked;
  if c.id is null then raise exception 'no_session'; end if;
  if p_role is not null and c.role <> p_role then raise exception 'not_allowed'; end if;
  return c;
end $$;

-- Recordings and unanswered drafts disappear after seven days.
create function app.sweep() returns void language sql security definer set search_path = '' as $$
  delete from app.sessions where expires_at < now();
  delete from app.failures where at < now() - interval '10 minutes';
  delete from app.stories where status in ('waiting','unclear','review') and created_at < now() - interval '7 days';
  delete from app.help where created_at < now() - interval '7 days';
$$;

create function public.open_door(p_code_hash text, p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c app.cards;
begin
  perform app.sweep();
  if (select count(*) from app.failures where at > now() - interval '1 minute') >= 40 then
    return jsonb_build_object('error', 'busy');
  end if;
  select * into c from app.cards where code_hash = p_code_hash and not blocked;
  if c.id is null then
    insert into app.failures default values;
    return jsonb_build_object('error', 'unknown');
  end if;
  if length(p_token) < 40 then raise exception 'weak_token'; end if;
  insert into app.sessions (token_hash, card) values (app.hash(p_token), c.id);
  return jsonb_build_object('role', c.role, 'room', c.room, 'face', c.face);
end $$;

create function public.leave(p_token text) returns void language sql security definer set search_path = '' as
$$ delete from app.sessions where token_hash = app.hash(p_token) $$;

create function public.me(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token);
begin
  return jsonb_build_object('role', c.role, 'room', c.room, 'face', c.face,
    'roomName', (select name from app.rooms where slug = c.room),
    'story', (select jsonb_build_object('status', status, 'clean', case when status in ('review','ready') then clean end)
              from app.stories where card = c.id),
    'unread', (select coalesce((select from_clinician from app.help where card = c.id order by created_at desc limit 1), false)));
end $$;

create function public.list_rooms(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token);
  return (select jsonb_agg(jsonb_build_object('slug', r.slug, 'name', r.name, 'meets', r.meets,
    'free', r.capacity - (select count(*) from app.cards k where k.room = r.slug)) order by r.position) from app.rooms r);
end $$;

create function public.choose_room(p_token text, p_room text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member'); r app.rooms;
begin
  if c.room is not null then return jsonb_build_object('error', 'has_room'); end if;
  select * into r from app.rooms where slug = p_room for update;
  if r.slug is null then return jsonb_build_object('error', 'unknown'); end if;
  if (select count(*) from app.cards where room = p_room) >= r.capacity then return jsonb_build_object('error', 'full'); end if;
  update app.cards set room = p_room where id = c.id;
  return '{"ok":true}'::jsonb;
end $$;

create function public.taken_faces(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  return coalesce((select jsonb_agg(face) from app.cards where room = c.room and face is not null and id <> c.id), '[]'::jsonb);
end $$;

create function public.choose_face(p_token text, p_face text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  if c.room is null then return jsonb_build_object('error', 'no_room'); end if;
  if c.face is not null then return jsonb_build_object('error', 'has_face'); end if;
  if p_face not in ('big-laugh','early-riser','tea-lover','slow-dancer','night-walker','bookworm','good-cook','daydreamer','storyteller')
    then return jsonb_build_object('error', 'unknown'); end if;
  update app.cards set face = p_face where id = c.id;
  return '{"ok":true}'::jsonb;
exception when unique_violation then return jsonb_build_object('error', 'taken');
end $$;

create function public.send_story(p_token text, p_text text, p_audio text, p_mime text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  if c.face is null then return jsonb_build_object('error', 'no_face'); end if;
  if coalesce(length(trim(p_text)), 0) = 0 and coalesce(length(p_audio), 0) = 0 then return jsonb_build_object('error', 'empty'); end if;
  if length(p_text) > 4000 or length(p_audio) > 2800000 then return jsonb_build_object('error', 'long'); end if;
  if p_mime is not null and p_mime not in ('audio/webm','audio/mp4','audio/ogg') then return jsonb_build_object('error', 'type'); end if;
  if exists (select 1 from app.stories where card = c.id and status = 'telling') then return jsonb_build_object('error', 'telling'); end if;
  delete from app.stories where card = c.id;
  insert into app.stories (card, room, raw, audio, mime) values (c.id, c.room, nullif(trim(p_text), ''), p_audio, p_mime);
  return '{"ok":true}'::jsonb;
end $$;

create function public.say_yes(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  update app.stories set status = 'ready', raw = null, audio = null, mime = null where card = c.id and status = 'review';
  return jsonb_build_object('ok', found);
end $$;

create function public.drop_story(p_token text) returns void language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  update app.rooms set current_story = null where current_story = (select id from app.stories where card = c.id);
  delete from app.stories where card = c.id;
end $$;

-- What a circle shows. Deliberately says nothing about who wrote the story.
create function public.circle(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member'); r app.rooms; s app.stories;
begin
  select * into r from app.rooms where slug = c.room;
  select * into s from app.stories where id = r.current_story;
  return jsonb_build_object('room', r.name, 'slug', r.slug, 'meets', r.meets, 'face', c.face,
    'members', coalesce((select jsonb_agg(jsonb_build_object('face', k.face, 'signal', g.kind) order by k.face)
       from app.cards k left join app.signals g on g.card = k.id and g.story = s.id
       where k.room = r.slug and k.face is not null and k.id <> c.id), '[]'::jsonb),
    'mine', (select kind from app.signals where card = c.id and story = s.id),
    'story', case when s.id is null then null else jsonb_build_object('id', s.id, 'text', s.clean, 'number', r.told + 1,
       'seconds', extract(epoch from now() - r.started_at)) end,
    'answers', coalesce((select jsonb_agg(a.body order by a.created_at) from app.answers a where a.story = s.id and a.ok), '[]'::jsonb));
end $$;

create function public.send_signal(p_token text, p_kind text) returns void language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member'); s uuid;
begin
  select current_story into s from app.rooms where slug = c.room;
  if s is null then return; end if;
  if p_kind is null then delete from app.signals where story = s and card = c.id; return; end if;
  insert into app.signals (story, card, kind) values (s, c.id, p_kind) on conflict (story, card) do update set kind = excluded.kind;
end $$;

create function public.send_answer(p_token text, p_text text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member'); s uuid;
begin
  select current_story into s from app.rooms where slug = c.room;
  if s is null then return jsonb_build_object('error', 'no_story'); end if;
  if length(trim(p_text)) not between 1 and 400 then return jsonb_build_object('error', 'length'); end if;
  if (select count(*) from app.answers where story = s and card = c.id) >= 3 then return jsonb_build_object('error', 'many'); end if;
  insert into app.answers (story, card, body) values (s, c.id, trim(p_text));
  return '{"ok":true}'::jsonb;
end $$;

create function public.help_send(p_token text, p_text text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  if length(trim(p_text)) not between 1 and 2000 then return jsonb_build_object('error', 'length'); end if;
  insert into app.help (card, from_clinician, body) values (c.id, false, trim(p_text));
  return '{"ok":true}'::jsonb;
end $$;

create function public.help_read(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c app.cards := app.who(p_token, 'member');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('clinician', from_clinician, 'body', body) order by created_at)
    from app.help where card = c.id), '[]'::jsonb);
end $$;

-- Helper's desk
create function public.desk(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'helper'); perform app.sweep();
  return jsonb_build_object(
    'stories', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'face', k.face, 'room', r.name, 'raw', s.raw,
        'audio', s.audio is not null, 'alerted', s.alerted, 'minutes', floor(extract(epoch from now() - s.created_at) / 60)) order by s.created_at)
      from app.stories s join app.cards k on k.id = s.card join app.rooms r on r.slug = s.room where s.status = 'waiting'), '[]'::jsonb),
    'answers', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'body', a.body, 'room', r.name) order by a.created_at)
      from app.answers a join app.stories s on s.id = a.story join app.rooms r on r.slug = s.room where not a.ok), '[]'::jsonb),
    'rooms', (select jsonb_agg(jsonb_build_object('slug', r.slug, 'name', r.name, 'telling', r.current_story is not null,
        'people', (select count(*) from app.cards k where k.room = r.slug and k.face is not null),
        'ready', (select count(*) from app.stories s where s.room = r.slug and s.status = 'ready')) order by r.position) from app.rooms r));
end $$;

create function public.story_audio(p_token text, p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'helper');
  return (select jsonb_build_object('audio', audio, 'mime', mime) from app.stories where id = p_id and status = 'waiting');
end $$;

create function public.send_back(p_token text, p_id uuid, p_text text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'helper');
  if length(trim(p_text)) not between 1 and 2000 then return jsonb_build_object('error', 'length'); end if;
  update app.stories set clean = trim(p_text), status = 'review' where id = p_id and status = 'waiting';
  return jsonb_build_object('ok', found);
end $$;

create function public.unclear(p_token text, p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'helper');
  update app.stories set status = 'unclear', raw = null, audio = null, mime = null where id = p_id and status = 'waiting';
end $$;

create function public.alert_clinician(p_token text, p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'helper');
  update app.stories set alerted = true where id = p_id;
end $$;

create function public.check_answer(p_token text, p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'helper');
  if p_ok then update app.answers set ok = true where id = p_id; else delete from app.answers where id = p_id; end if;
end $$;

-- Ends the story being told (and deletes it), then starts a random ready one, so order gives nothing away.
create function public.next_story(p_token text, p_room text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r app.rooms; n uuid;
begin
  perform app.who(p_token, 'helper');
  select * into r from app.rooms where slug = p_room for update;
  if r.slug is null then return jsonb_build_object('error', 'unknown'); end if;
  if r.current_story is not null then delete from app.stories where id = r.current_story; end if;
  -- In a very small circle everyone can work out whose story it is.
  if (select count(*) from app.cards where room = p_room and face is not null) < 4 then
    update app.rooms set current_story = null, told = 0 where slug = p_room;
    return jsonb_build_object('error', 'too_few');
  end if;
  select id into n from app.stories where room = p_room and status = 'ready' order by random() limit 1;
  if n is not null then update app.stories set status = 'telling' where id = n; end if;
  update app.rooms set current_story = n, started_at = now(),
    told = case when n is null then 0 when r.current_story is null then 0 else r.told + 1 end where slug = p_room;
  return jsonb_build_object('telling', n is not null);
end $$;

-- Clinician
create function public.clinic(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'clinician');
  return coalesce((select jsonb_agg(jsonb_build_object('card', k.id, 'face', k.face, 'room', r.name,
      'alerted', coalesce(s.alerted, false), 'raw', case when s.alerted then coalesce(s.raw, s.clean) end,
      'messages', coalesce((select jsonb_agg(jsonb_build_object('clinician', h.from_clinician, 'body', h.body) order by h.created_at)
        from app.help h where h.card = k.id), '[]'::jsonb)) order by coalesce(s.alerted, false) desc, k.id)
    from app.cards k left join app.rooms r on r.slug = k.room left join app.stories s on s.card = k.id
    where s.alerted or exists (select 1 from app.help h where h.card = k.id)), '[]'::jsonb);
end $$;

create function public.clinic_reply(p_token text, p_card uuid, p_text text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.who(p_token, 'clinician');
  if length(trim(p_text)) not between 1 and 2000 then raise exception 'length'; end if;
  insert into app.help (card, from_clinician, body) values (p_card, true, trim(p_text));
end $$;
