-- Only the ticket fields required for the organizer's attendee list are exposed.
grant select (registration_id, code, status) on public.tickets to authenticated;

create policy tickets_read_owner on public.tickets
  for select to authenticated
  using (exists (
    select 1 from public.registrations r
    join public.events e on e.id = r.event_id
    where r.id = tickets.registration_id and e.owner_id = (select auth.uid())
  ));
