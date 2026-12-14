"use server";

import { sendTicketEmail } from "../../../../lib/send-ticket-email";
import { isTicketAccessToken } from "../../../../lib/ticket-access";
import { loadTicket, submitRegistration } from "../../../../lib/supabase/server";
import type { RegistrationRequest, RegistrationResponse, RegistrationFailure } from "../../../../lib/registration";

export async function registerForEvent(request: RegistrationRequest): Promise<RegistrationResponse | { status: RegistrationFailure }> {
  const result = await submitRegistration(request);
  if (result.status !== "confirmed") return result;

  let emailSent = false;
  try {
    if (isTicketAccessToken(result.ticketAccessToken)) {
      const ticket = await loadTicket(result.ticketAccessToken);
      if (!ticket) throw new Error("La entrada emitida no está disponible.");
      await sendTicketEmail(ticket, result.ticketAccessToken);
      emailSent = true;
    }
  } catch (error) {
    console.error("No se pudo enviar la entrada por correo.", error instanceof Error ? error.message : "");
  }

  return { ...result, emailSent };
}
