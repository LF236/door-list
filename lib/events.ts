export type Event = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  venue: string;
};

export type TicketType = { id: string; name: string };
export type EventTicketAvailability = { id: string; name: string; remaining: number };
export type PublicEvent = Event & { ticketTypes: EventTicketAvailability[] };
export type PublicTicketType = TicketType & { available: boolean; remaining?: number };
export type PublicRegistrationEvent = Omit<Event, "id"> & { ticketTypes: PublicTicketType[] };

export type OrganizerTicketType = TicketType & { maxCapacity: number };
export type OrganizerEvent = Event & {
  status: "borrador" | "publicado";
  maxCapacity: number | null;
  ticketTypes: OrganizerTicketType[];
};

export type RegistrationCounts = {
  total: number;
  byTicketType: Partial<Record<string, number>>;
};

export type Ticket = {
  code: string;
  status: "valid" | "used" | "revoked";
  attendeeName: string;
  attendeeEmail: string;
  eventTitle: string;
  startsAt: string;
  venue: string;
  ticketTypeName: string;
};
