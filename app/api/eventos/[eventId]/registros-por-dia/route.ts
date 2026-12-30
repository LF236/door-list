import type { DailyRegistration, DailyRegistrationsResponse } from "../../../../../lib/daily-registrations";
import { authenticateOrganizer } from "../../../../../lib/supabase/organizer";
import { isUuid } from "../../../../../lib/uuid";

const headers = { "Cache-Control": "private, no-store" };

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  if (!isUuid(eventId)) return failure("El identificador del evento no es válido.", 400);

  const unavailable = () => failure("No pudimos consultar los registros por día.", 500);
  try {
    const organizer = await authenticateOrganizer(request);
    if (!organizer) return failure("Inicia sesión para consultar los registros.", 401);

    const { client } = organizer;
    const { data, error } = await client.rpc("get_daily_registrations", { p_event_id: eventId });
    if (error) return unavailable();
    if (data === null) return failure("El evento no está disponible.", 404);

    const result: DailyRegistrationsResponse = { days: data as DailyRegistration[] };
    return Response.json(result, { headers });
  } catch {
    return unavailable();
  }
}
