-- A null limit means the event has no overall capacity limit.
alter table public.events add column max_capacity integer check (max_capacity > 0);
grant insert (max_capacity) on public.events to authenticated;
grant update (max_capacity) on public.events to authenticated;

-- Lock the parent event before checking the total, so concurrent writes serialize.
create function public.check_ticket_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare event_limit integer; allocated bigint;
begin
  select max_capacity into event_limit from public.events where id = new.event_id for update;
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
revoke all on function public.check_ticket_capacity() from public;
create trigger ticket_capacity_before_write before insert or update of max_capacity on public.ticket_types
for each row execute function public.check_ticket_capacity();

create function public.check_event_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.max_capacity is not null and
     (select coalesce(sum(max_capacity), 0) from public.ticket_types where event_id = new.id) > new.max_capacity then
    raise exception 'El límite del evento es menor que la suma de los aforos asignados.' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.check_event_capacity() from public;
create trigger event_capacity_before_update before update of max_capacity on public.events
for each row execute function public.check_event_capacity();
