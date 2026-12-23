grant select (id, event_id, ticket_type_id, name, email, created_at)
  on public.registrations to authenticated;

create policy registrations_read_owner on public.registrations
  for select to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = registrations.event_id
        and e.owner_id = (select auth.uid())
    )
  );
