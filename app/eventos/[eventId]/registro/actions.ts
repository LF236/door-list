"use server";

import { sendTicketEmail } from "../../../send-ticket-email";
import { isTicketAccessToken } from "../../../ticket-access";
import { loadTicket, ticketRpc } from "../../../ticket-server";

type RegistrationResult =
  | { status: "confirmed"; ticket_name: string; ticket_access_token?: string }
  | { status: "duplicate_email" | "event_unavailable" | "ticket_unavailable" | "invalid_name" | "invalid_email" | "retry" };

export async function registerForEvent(eventId: string, ticketTypeId: string, name: string, email: string) {
  const result = await ticketRpc<RegistrationResult>("register_for_event", {
    p_event_id: eventId,
    p_ticket_type_id: ticketTypeId,
    p_name: name,
    p_email: email,
  });
  if (result.status !== "confirmed") return result;

  let emailSent = false;
  try {
    if (isTicketAccessToken(result.ticket_access_token)) {
      const ticket = await loadTicket(result.ticket_access_token);
      if (!ticket) throw new Error("La entrada emitida no está disponible.");
      await sendTicketEmail(ticket, result.ticket_access_token);
      emailSent = true;
    }
  } catch (error) {
    console.error("No se pudo enviar la entrada por correo.", error instanceof Error ? error.message : "");
  }

  return { ...result, emailSent };
}
