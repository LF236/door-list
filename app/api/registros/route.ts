import { sendTicketEmail } from "../../../lib/send-ticket-email";
import { isTicketAccessToken } from "../../../lib/ticket-access";
import { loadTicket, submitRegistration } from "../../../lib/supabase/server";
import type { ApiError, RegistrationFailure, RegistrationRequest, RegistrationResponse } from "../../../lib/registration";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const failureStatuses: Record<RegistrationFailure, number> = {
  duplicate_email: 409,
  event_unavailable: 404,
  ticket_unavailable: 409,
  invalid_name: 422,
  invalid_email: 422,
  retry: 503,
};

function isRegistrationRequest(value: unknown): value is RegistrationRequest {
  if (!value || typeof value !== "object") return false;
  const body = value as Partial<Record<keyof RegistrationRequest, unknown>>;
  return typeof body.eventId === "string" && uuid.test(body.eventId)
    && typeof body.ticketTypeId === "string" && uuid.test(body.ticketTypeId)
    && typeof body.name === "string" && typeof body.email === "string";
}

function errorResponse(error: string, status: number, headers?: HeadersInit) {
  return Response.json({ error } satisfies ApiError, { status, headers });
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!isRegistrationRequest(body)) return errorResponse("invalid_request", 400);

  try {
    const result = await submitRegistration(body);
    if (result.status !== "confirmed") {
      if (!Object.hasOwn(failureStatuses, result.status)) return errorResponse("registration_failed", 500);
      return errorResponse(result.status, failureStatuses[result.status]);
    }

    let emailSent = false;
    try {
      if (isTicketAccessToken(result.ticketAccessToken)) {
        const ticket = await loadTicket(result.ticketAccessToken);
        if (!ticket) throw new Error("The issued ticket could not be loaded.");
        await sendTicketEmail(ticket, result.ticketAccessToken);
        emailSent = true;
      }
    } catch {
      console.error("Could not send the issued ticket by email.");
    }

    return Response.json({ ...result, emailSent } satisfies RegistrationResponse, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    console.error("Could not confirm the registration.");
    return errorResponse("registration_failed", 500);
  }
}

function methodNotAllowed() {
  return errorResponse("method_not_allowed", 405, { Allow: "POST, OPTIONS" });
}

export {
  methodNotAllowed as GET, methodNotAllowed as HEAD, methodNotAllowed as PUT,
  methodNotAllowed as PATCH, methodNotAllowed as DELETE,
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { Allow: "POST, OPTIONS" } });
}
