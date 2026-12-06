create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  title text not null check (length(trim(title)) > 0),
  description text not null,
  starts_at timestamptz not null,
  venue text not null check (length(trim(venue)) > 0),
  status text not null default 'borrador' check (status in ('borrador', 'publicado')),
  ticket_type_count integer not null default 0 check (ticket_type_count >= 0),
  constraint published_event_has_ticket_type check (status <> 'publicado' or ticket_type_count > 0)
);

create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  max_capacity integer not null check (max_capacity > 0),
  unique (event_id, name)
);

create function public.update_ticket_type_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.events set ticket_type_count = ticket_type_count + 1 where id = new.event_id;
    return new;
  end if;
  update public.events set ticket_type_count = ticket_type_count - 1 where id = old.event_id;
  return old;
end;
$$;
revoke all on function public.update_ticket_type_count() from public;
create trigger ticket_type_count_after_insert after insert on public.ticket_types
for each row execute function public.update_ticket_type_count();
create trigger ticket_type_count_after_delete after delete on public.ticket_types
for each row execute function public.update_ticket_type_count();

alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
revoke all on public.events, public.ticket_types from anon, authenticated;
grant select on public.events, public.ticket_types to anon, authenticated;
grant insert (title, description, starts_at, venue, status) on public.events to authenticated;
grant update (title, description, starts_at, venue, status) on public.events to authenticated;
grant delete on public.events to authenticated;
grant insert (event_id, name, max_capacity) on public.ticket_types to authenticated;
grant update (name, max_capacity) on public.ticket_types to authenticated;
grant delete on public.ticket_types to authenticated;

create policy events_read on public.events for select to anon, authenticated
using (status = 'publicado' or owner_id = (select auth.uid()));
create policy events_insert on public.events for insert to authenticated
with check (owner_id = (select auth.uid()));
create policy events_update on public.events for update to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy events_delete on public.events for delete to authenticated
using (owner_id = (select auth.uid()));
create policy ticket_types_read on public.ticket_types for select to anon, authenticated
using (exists (select 1 from public.events e where e.id = event_id and (e.status = 'publicado' or e.owner_id = (select auth.uid()))));
create policy ticket_types_insert on public.ticket_types for insert to authenticated
with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy ticket_types_update on public.ticket_types for update to authenticated
using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())))
with check (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
create policy ticket_types_delete on public.ticket_types for delete to authenticated
using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = (select auth.uid())));
