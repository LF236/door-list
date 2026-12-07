alter table public.ticket_types
  add constraint ticket_types_event_id_id_key unique (event_id, id);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  ticket_type_id uuid not null,
  name text not null,
  email text not null,
  created_at timestamptz not null default clock_timestamp(),
  constraint registrations_event_email_key unique (event_id, email),
  constraint registrations_ticket_type_fkey foreign key (event_id, ticket_type_id)
    references public.ticket_types(event_id, id) on delete restrict
);
create index registrations_event_ticket_idx on public.registrations (event_id, ticket_type_id);

alter table public.registrations enable row level security;
revoke all on public.registrations from public, anon, authenticated;

create function public.registration_day(p_timestamp timestamptz) returns date
language sql immutable set search_path = '' as $$
  select ((p_timestamp at time zone 'UTC') - interval '6 hours')::date;
$$;
revoke all on function public.registration_day(timestamptz) from public, anon, authenticated;

create function public.get_public_registration_event(p_event_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', e.title, 'description', e.description, 'starts_at', e.starts_at, 'venue', e.venue,
    'ticket_types', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'available', t.max_capacity > (
          select count(*) from public.registrations r
          where r.event_id = e.id and r.ticket_type_id = t.id
        )
      ) order by t.name, t.id)
      from public.ticket_types t where t.event_id = e.id
    ), '[]'::jsonb)
  )
  from public.events e
  where e.id = p_event_id and e.status = 'publicado'
    and public.registration_day(e.starts_at) >= public.registration_day(statement_timestamp());
$$;

create function public.register_for_event(
  p_event_id uuid, p_ticket_type_id uuid, p_name text, p_email text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  event_row public.events%rowtype;
  ticket_row public.ticket_types%rowtype;
  attendee_name text := regexp_replace(p_name, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  attendee_email text := lower(regexp_replace(p_email, '^[[:space:]]+|[[:space:]]+$', '', 'g'));
begin
  if attendee_name is null or char_length(attendee_name) not between 1 and 120 then
    return jsonb_build_object('status', 'invalid_name');
  end if;

  if attendee_email is null or char_length(attendee_email) > 254
    or attendee_email !~ '^[^[:space:]@]+@[^[:space:]@.]+([.][^[:space:]@.]+)+$' then
    return jsonb_build_object('status', 'invalid_email');
  end if;

  -- Serialize submissions with event edits and with changes to allocated capacity.
  select * into event_row from public.events where id = p_event_id for no key update;
  if not found or event_row.status <> 'publicado' then
    return jsonb_build_object('status', 'event_unavailable');
  end if;

  -- Organizer edits can already hold the ticket row while waiting for the event.
  -- NOWAIT gives the attendee a retryable response instead of a lock cycle.
  begin
    select * into ticket_row from public.ticket_types
    where id = p_ticket_type_id and event_id = p_event_id for share nowait;
  exception when lock_not_available then
    return jsonb_build_object('status', 'retry');
  end;

  if public.registration_day(event_row.starts_at) < public.registration_day(clock_timestamp()) then
    return jsonb_build_object('status', 'event_unavailable');
  end if;

  if exists (
    select 1 from public.registrations where event_id = p_event_id and email = attendee_email
  ) then
    return jsonb_build_object('status', 'duplicate_email');
  end if;

  if ticket_row.id is null or ticket_row.max_capacity <= (
    select count(*) from public.registrations
    where event_id = p_event_id and ticket_type_id = p_ticket_type_id
  ) then
    return jsonb_build_object('status', 'ticket_unavailable');
  end if;

  insert into public.registrations (event_id, ticket_type_id, name, email)
    values (p_event_id, p_ticket_type_id, attendee_name, attendee_email)
    on conflict on constraint registrations_event_email_key do nothing;
  if not found then
    return jsonb_build_object('status', 'duplicate_email');
  end if;

  return jsonb_build_object('status', 'confirmed', 'ticket_name', ticket_row.name);
end;
$$;

revoke all on function public.get_public_registration_event(uuid) from public, anon, authenticated;
grant execute on function public.get_public_registration_event(uuid) to anon, authenticated;
revoke all on function public.register_for_event(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.register_for_event(uuid, uuid, text, text) to anon, authenticated;

create or replace function public.check_ticket_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare event_limit integer; allocated bigint;
begin
  select max_capacity into event_limit from public.events where id = new.event_id for update;
  if tg_op = 'UPDATE' and new.max_capacity < old.max_capacity and new.max_capacity < (
    select count(*) from public.registrations
    where event_id = new.event_id and ticket_type_id = new.id
  ) then
    raise exception 'El aforo no puede ser menor que el número de registros confirmados.' using errcode = '23514';
  end if;

  if event_limit is not null then
    select coalesce(sum(max_capacity), 0) into allocated from public.ticket_types
      where event_id = new.event_id and id <> new.id;
    if allocated + new.max_capacity > event_limit then
      raise exception 'La suma de los aforos supera el límite del evento.' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
