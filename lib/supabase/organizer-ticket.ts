import type { SupabaseClient } from "@supabase/supabase-js";
import type { Ticket } from "../events";

type RegistrationWithTicket = {
  name: string;
  email: string;
  events: { title: string; starts_at: string; venue: string };
  ticket_types: { name: string };
  tickets: Pick<Ticket, "code" | "status">;
};

export async function readOrganizerTicket(
  client: SupabaseClient, ownerId: string, eventId: string, registrationId: string,
): Promise<Ticket | null> {
  const { data, error } = await client.from("registrations")
    .select("name,email,events!inner(title,starts_at,venue),ticket_types!inner(name),tickets!inner(code,status)")
    .eq("id", registrationId)
    .eq("event_id", eventId)
    .eq("events.owner_id", ownerId)
    .maybeSingle<RegistrationWithTicket>();
  if (error) throw error;
  if (!data) return null;

  return {
    code: data.tickets.code,
    status: data.tickets.status,
    attendeeName: data.name,
    attendeeEmail: data.email,
    eventTitle: data.events.title,
    startsAt: data.events.starts_at,
    venue: data.events.venue,
    ticketTypeName: data.ticket_types.name,
  };
}
