import type { Ticket } from "./events";

export type RegistrationRequest = {
  eventId: string;
  ticketTypeId: string;
  name: string;
  email: string;
};

export type Registration = Pick<RegistrationRequest, "ticketTypeId" | "name" | "email"> & {
  id: string;
  ticketStatus: Ticket["status"] | null;
};

export type RegistrationFailure =
  | "duplicate_email"
  | "event_unavailable"
  | "ticket_unavailable"
  | "invalid_name"
  | "invalid_email"
  | "retry";

export type RegistrationConfirmation = {
  status: "confirmed";
  ticketTypeName: string;
  ticketAccessToken?: string;
};

export type RegistrationResult = RegistrationConfirmation | { status: RegistrationFailure };
export type RegistrationResponse = RegistrationConfirmation & { emailSent: boolean };

export type ApiError = { error: string };
