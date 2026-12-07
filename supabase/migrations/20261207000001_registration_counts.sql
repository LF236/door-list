create function public.get_event_registration_counts(p_event_ids uuid[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.id, (
    select count(*) from public.registrations r where r.event_id = e.id
  )), '{}'::jsonb)
  from public.events e
  where e.id = any(p_event_ids) and e.owner_id = (select auth.uid());
$$;

revoke all on function public.get_event_registration_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.get_event_registration_counts(uuid[]) to authenticated;

create or replace function public.get_public_registration_event(p_event_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'title', e.title, 'description', e.description, 'starts_at', e.starts_at, 'venue', e.venue,
    'ticket_types', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'available', availability.remaining > 0,
        'remaining', availability.remaining
      ) order by t.name, t.id)
      from public.ticket_types t
      cross join lateral (
        select greatest(t.max_capacity - count(*), 0) as remaining
        from public.registrations r
        where r.event_id = t.event_id and r.ticket_type_id = t.id
      ) availability
      where t.event_id = e.id
    ), '[]'::jsonb)
  )
  from public.events e
  where e.id = p_event_id and e.status = 'publicado'
    and public.registration_day(e.starts_at) >= public.registration_day(statement_timestamp());
$$;
