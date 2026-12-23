alter table public.events add column first_published_at timestamptz;

create function public.record_first_event_publication() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'publicado' and new.first_published_at is null
    and (tg_op = 'INSERT' or old.status <> 'publicado') then
    new.first_published_at := clock_timestamp();
  end if;
  return new;
end;
$$;

create trigger events_record_first_publication
before insert or update of status on public.events
for each row execute function public.record_first_event_publication();

create function public.get_daily_registrations(p_event_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    with daily as (
      select public.registration_day(r.created_at) as day, count(*) as total
      from public.registrations r
      where r.event_id = e.id
      group by 1
    ), bounds as (
      select least(public.registration_day(e.first_published_at), min(day)) as first_day,
        greatest(max(day), least(public.registration_day(e.starts_at),
          public.registration_day(statement_timestamp()))) as last_day
      from daily
    )
    select jsonb_agg(jsonb_build_object('date', to_char(b.first_day + s.offset_days, 'YYYY-MM-DD'),
      'count', coalesce(d.total, 0)) order by s.offset_days)
    from bounds b
    cross join lateral generate_series(0, greatest(b.last_day, b.first_day) - b.first_day) s(offset_days)
    left join daily d on d.day = b.first_day + s.offset_days
  ), '[]'::jsonb)
  from public.events e
  where e.id = p_event_id and e.owner_id = (select auth.uid()) and e.status = 'publicado';
$$;

revoke all on function public.get_daily_registrations(uuid) from public, anon, authenticated;
grant execute on function public.get_daily_registrations(uuid) to authenticated;
