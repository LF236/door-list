import { createClient } from "@supabase/supabase-js";
import type { DailyRegistration, DailyRegistrationsResponse } from "../../../../../lib/daily-registrations";
import { supabaseConfig } from "../../../../../lib/supabase/config";
import { isUuid } from "../../../../../lib/uuid";

const headers = { "Cache-Control": "private, no-store" };

function failure(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  if (!isUuid(eventId)) return failure("El identificador del evento no es válido.", 400);

  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return failure("Inicia sesión para consultar los registros.", 401);

  const unavailable = () => failure("No pudimos consultar los registros por día.", 500);
  if (!supabaseConfig) return unavailable();

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8000)]);
    const client = createClient(supabaseConfig.url, supabaseConfig.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        headers: { Authorization: `Bearer ${token}` },
        fetch: (input, init) => fetch(input, { ...init, signal, cache: "no-store" }),
      },
    });
    const { data: auth, error: authError } = await client.auth.getUser(token);
    if (authError && (!authError.status || authError.status >= 500)) return unavailable();
    if (!auth.user) return failure("Inicia sesión para consultar los registros.", 401);

    const { data, error } = await client.rpc("get_daily_registrations", { p_event_id: eventId });
    if (error) return unavailable();
    if (data === null) return failure("El evento no está disponible.", 404);

    const result: DailyRegistrationsResponse = { days: data as DailyRegistration[] };
    return Response.json(result, { headers });
  } catch {
    return unavailable();
  }
}
