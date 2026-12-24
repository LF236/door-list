create function public.get_public_open_events() returns table (
  id uuid,
  title text,
  description text,
  starts_at timestamptz,
  venue text,
  ticket_types jsonb
)
language sql stable security definer set search_path = '' as $$
  select
    e.id,
    e.title,
    e.description,
    e.starts_at,
    e.venue,
    jsonb_agg(jsonb_build_object(
      'id', t.id,
      'name', t.name,
      'remaining', availability.remaining
    ) order by t.name, t.id) as ticket_types
  from public.events e
  join public.ticket_types t on t.event_id = e.id
  cross join lateral (
    select greatest(t.max_capacity - count(r.id), 0)::integer as remaining
    from public.registrations r
    where r.event_id = e.id and r.ticket_type_id = t.id
  ) availability
  where e.status = 'publicado'
    and public.registration_day(e.starts_at) >= public.registration_day(statement_timestamp())
  group by e.id
  having bool_or(availability.remaining > 0)
  order by e.starts_at asc, e.id asc;
$$;

revoke all on function public.get_public_open_events() from public, anon, authenticated;
grant execute on function public.get_public_open_events() to anon, authenticated;
