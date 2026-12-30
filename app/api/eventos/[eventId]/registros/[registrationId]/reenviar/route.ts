import { randomUUID } from "node:crypto";
import { sendTicketEmail } from "../../../../../../../lib/send-ticket-email";
import { authenticateOrganizer } from "../../../../../../../lib/supabase/organizer";
import { readOrganizerTicket } from "../../../../../../../lib/supabase/organizer-ticket";
import { isUuid } from "../../../../../../../lib/uuid";

const headers = { "Cache-Control": "private, no-store" };

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

type Params = { eventId: string; registrationId: string };

export async function POST(request: Request, { params }: { params: Promise<Params> }) {
  const { eventId, registrationId } = await params;
  if (!isUuid(eventId) || !isUuid(registrationId)) return failure("El registro no es válido.", 400);

  try {
    const organizer = await authenticateOrganizer(request);
    if (!organizer) return failure("Inicia sesión para reenviar la entrada.", 401);

    const ticket = await readOrganizerTicket(organizer.client, organizer.ownerId, eventId, registrationId);
    if (!ticket) return failure("La entrada no está disponible.", 404);
    if (ticket.status !== "valid") return failure("Solo puedes reenviar entradas válidas.", 409);

    try {
      // Each intentional resend needs its own key, shared across provider retries.
      await sendTicketEmail(ticket, randomUUID());
      return new Response(null, { status: 204, headers });
    } catch {
      return failure("No pudimos reenviar la entrada. Inténtalo de nuevo.", 502);
    }
  } catch {
    return failure("No pudimos consultar la entrada. Inténtalo de nuevo.", 500);
  }
}
