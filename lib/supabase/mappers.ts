import type {
  Event, EventTicketAvailability, OrganizerEvent, PublicEvent, PublicRegistrationEvent, PublicTicketType, RegistrationCounts, Ticket,
} from "../events";
import type { Registration, RegistrationFailure, RegistrationRequest, RegistrationResult } from "../registration";

type EventDetailsRow = Omit<Event, "id" | "startsAt"> & { starts_at: string };

export type EventRow = EventDetailsRow & { id: string };
export type PublicEventRow = EventRow & { ticket_types: EventTicketAvailability[] };
export type OrganizerEventRow = EventRow & {
  status: OrganizerEvent["status"];
  max_capacity: number | null;
  ticket_types: { id: string; name: string; max_capacity: number }[];
};
export type RegistrationEventRow = EventDetailsRow & { ticket_types: PublicTicketType[] };
type RegistrationRow = Pick<Registration, "id" | "name" | "email"> & {
  ticket_type_id: string;
  tickets: Pick<Ticket, "status"> | Pick<Ticket, "status">[] | null;
};
export type RegistrationCountsRow = {
  total: number;
  by_ticket_type: RegistrationCounts["byTicketType"];
};
export type TicketRow = Pick<Ticket, "code" | "status" | "venue"> & {
  attendee_name: string;
  attendee_email: string;
  event_title: string;
  starts_at: string;
  ticket_name: string;
};
export type RegistrationResultRow =
  | { status: "confirmed"; ticket_name: string; ticket_access_token?: string }
  | { status: RegistrationFailure };

function mapEventDetails(row: EventDetailsRow) {
  return { title: row.title, description: row.description, startsAt: row.starts_at, venue: row.venue };
}

export function mapEvent(row: EventRow): Event {
  return { id: row.id, ...mapEventDetails(row) };
}

export function mapPublicEvent(row: PublicEventRow): PublicEvent {
  return { ...mapEvent(row), ticketTypes: row.ticket_types };
}

export function mapOrganizerEvent(row: OrganizerEventRow): OrganizerEvent {
  return {
    ...mapEvent(row),
    status: row.status,
    maxCapacity: row.max_capacity,
    ticketTypes: row.ticket_types.map(type => ({ id: type.id, name: type.name, maxCapacity: type.max_capacity })),
  };
}

export function mapRegistrationEvent(row: RegistrationEventRow): PublicRegistrationEvent {
  return { ...mapEventDetails(row), ticketTypes: row.ticket_types };
}

export function mapRegistration(row: RegistrationRow): Registration {
  const ticket = Array.isArray(row.tickets) ? row.tickets[0] : row.tickets;
  return {
    id: row.id, name: row.name, email: row.email,
    ticketTypeId: row.ticket_type_id, ticketStatus: ticket?.status ?? null,
  };
}

export function mapRegistrationCounts(row: RegistrationCountsRow): RegistrationCounts {
  return { total: row.total, byTicketType: row.by_ticket_type };
}

export function mapTicket(row: TicketRow): Ticket {
  return {
    code: row.code,
    status: row.status,
    attendeeName: row.attendee_name,
    attendeeEmail: row.attendee_email,
    eventTitle: row.event_title,
    startsAt: row.starts_at,
    venue: row.venue,
    ticketTypeName: row.ticket_name,
  };
}

export function mapRegistrationResult(row: RegistrationResultRow): RegistrationResult {
  if (row.status !== "confirmed") return { status: row.status };
  return { status: row.status, ticketTypeName: row.ticket_name, ticketAccessToken: row.ticket_access_token };
}

export function registrationParams(request: RegistrationRequest) {
  return {
    p_event_id: request.eventId,
    p_ticket_type_id: request.ticketTypeId,
    p_name: request.name,
    p_email: request.email,
  };
}

export function eventPayload(event: Omit<OrganizerEvent, "id" | "ticketTypes">) {
  return {
    title: event.title, description: event.description, starts_at: event.startsAt,
    venue: event.venue, status: event.status, max_capacity: event.maxCapacity,
  };
}

export function ticketTypePayload(name: string, maxCapacity: number) {
  return { name, max_capacity: maxCapacity };
}

export function newTicketTypePayload(eventId: string, name: string, maxCapacity: number) {
  return { ...ticketTypePayload(name, maxCapacity), event_id: eventId };
}
