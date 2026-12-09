create function public.get_organizer_registration_counts(p_event_ids uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.id, jsonb_build_object(
    'total', counts.total,
    'by_ticket_type', counts.by_ticket_type
  )), '{}'::jsonb)
  from public.events e
  cross join lateral (
    select coalesce(sum(by_type.confirmed), 0) as total,
      coalesce(jsonb_object_agg(by_type.id, by_type.confirmed), '{}'::jsonb) as by_ticket_type
    from (
      select t.id, count(r.ticket_type_id) as confirmed
      from public.ticket_types t
      left join public.registrations r on r.event_id = t.event_id and r.ticket_type_id = t.id
      where t.event_id = e.id
      group by t.id
    ) by_type
  ) counts
  where e.id = any(p_event_ids) and e.owner_id = (select auth.uid());
$$;

revoke all on function public.get_organizer_registration_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.get_organizer_registration_counts(uuid[]) to authenticated;
