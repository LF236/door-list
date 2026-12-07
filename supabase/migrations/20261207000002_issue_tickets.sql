create table public.tickets (
  registration_id uuid primary key references public.registrations(id) on delete restrict,
  code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  access_token text not null unique default replace(
    gen_random_uuid()::text || gen_random_uuid()::text, '-', ''
  ),
  status text not null default 'valid' check (status in ('valid', 'used', 'revoked')),
  check (code ~ '^[0-9a-f]{32}$'),
  check (access_token ~ '^[0-9a-f]{64}$')
);

alter table public.tickets enable row level security;
revoke all on public.tickets from public, anon, authenticated;

create function public.issue_ticket_for_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.tickets (registration_id) values (new.id);
  return new;
end;
$$;
revoke all on function public.issue_ticket_for_registration() from public, anon, authenticated;

create trigger issue_ticket_after_registration
after insert on public.registrations
for each row execute function public.issue_ticket_for_registration();

insert into public.tickets (registration_id)
select id from public.registrations
on conflict (registration_id) do nothing;

create function public.get_public_ticket(p_access_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'code', t.code,
    'status', t.status,
    'attendee_name', r.name,
    'attendee_email', r.email,
    'event_title', e.title,
    'starts_at', e.starts_at,
    'venue', e.venue,
    'ticket_name', tt.name
  )
  from public.tickets t
  join public.registrations r on r.id = t.registration_id
  join public.events e on e.id = r.event_id
  join public.ticket_types tt on tt.id = r.ticket_type_id and tt.event_id = r.event_id
  where p_access_token ~ '^[0-9a-f]{64}$' and t.access_token = p_access_token;
$$;

revoke all on function public.get_public_ticket(text) from public, anon, authenticated;
grant execute on function public.get_public_ticket(text) to anon, authenticated;

create or replace function public.register_for_event(
  p_event_id uuid, p_ticket_type_id uuid, p_name text, p_email text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  event_row public.events%rowtype;
  ticket_row public.ticket_types%rowtype;
  new_registration_id uuid;
  ticket_access_token text;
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
    on conflict on constraint registrations_event_email_key do nothing
    returning id into new_registration_id;
  if not found then
    return jsonb_build_object('status', 'duplicate_email');
  end if;

  select access_token into strict ticket_access_token from public.tickets
  where registration_id = new_registration_id;

  return jsonb_build_object(
    'status', 'confirmed', 'ticket_name', ticket_row.name, 'ticket_access_token', ticket_access_token
  );
end;
$$;
