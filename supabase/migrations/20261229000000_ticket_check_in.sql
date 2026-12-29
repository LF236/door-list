create table public.event_staff (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (event_id, user_id)
);

alter table public.event_staff enable row level security;
revoke all on public.event_staff from public, anon, authenticated;
grant select, insert, delete on public.event_staff to authenticated;

create policy event_staff_owner on public.event_staff for all to authenticated
  using (exists (
    select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())
  ));

create function public.get_scan_events()
returns table (id uuid, title text, starts_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.id, e.title, e.starts_at
  from public.events e
  where e.status = 'publicado' and (
    e.owner_id = (select auth.uid()) or exists (
      select 1 from public.event_staff s
      where s.event_id = e.id and s.user_id = (select auth.uid())
    )
  )
  order by e.starts_at desc, e.id;
$$;

create function public.check_in_ticket(p_event_id uuid, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  entry record;
begin
  if not exists (select 1 from public.get_scan_events() where id = p_event_id) then
    raise insufficient_privilege;
  end if;

  -- A second gate waits for this transaction and sees the updated status.
  select t.registration_id, t.status, r.name, tt.name as ticket_name into entry
  from public.tickets t
  join public.registrations r on r.id = t.registration_id
  join public.ticket_types tt on tt.id = r.ticket_type_id
  where t.code = p_code and r.event_id = p_event_id and t.status in ('valid', 'used')
  for update of t;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if entry.status = 'valid' then
    update public.tickets set status = 'used' where registration_id = entry.registration_id;
  end if;

  return jsonb_build_object(
    'status', entry.status, 'attendee_name', entry.name, 'ticket_name', entry.ticket_name
  );
end;
$$;

revoke all on function public.get_scan_events(), public.check_in_ticket(uuid, text) from public, anon, authenticated;
grant execute on function public.get_scan_events(), public.check_in_ticket(uuid, text) to authenticated;
