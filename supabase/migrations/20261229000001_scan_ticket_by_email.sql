create function public.find_scan_ticket(p_event_id uuid, p_email text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  entry jsonb;
begin
  if not exists (select 1 from public.get_scan_events() where id = p_event_id) then
    raise insufficient_privilege;
  end if;

  select jsonb_build_object(
    'registration_id', r.id, 'status', t.status, 'attendee_name', r.name, 'ticket_name', tt.name
  ) into entry
  from public.registrations r
  join public.tickets t on t.registration_id = r.id
  join public.ticket_types tt on tt.id = r.ticket_type_id
  where r.event_id = p_event_id and r.email = lower(btrim(p_email))
    and t.status in ('valid', 'used');

  return coalesce(entry, jsonb_build_object('status', 'not_found'));
end;
$$;

-- Keep the QR code server-side and use the same row lock as a camera scan.
create function public.check_in_registration(p_event_id uuid, p_registration_id uuid) returns jsonb
language sql security definer set search_path = '' as $$
  select public.check_in_ticket(p_event_id, (
    select t.code from public.tickets t
    join public.registrations r on r.id = t.registration_id
    where r.id = p_registration_id and r.event_id = p_event_id
  ));
$$;

revoke all on function public.find_scan_ticket(uuid, text), public.check_in_registration(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.find_scan_ticket(uuid, text), public.check_in_registration(uuid, uuid)
  to authenticated;
