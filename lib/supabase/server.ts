import type { Event } from "../events";
import type { RegistrationRequest } from "../registration";
import { isRegistrationDay } from "../format";
import { isTicketAccessToken } from "../ticket-access";
import { supabaseConfig } from "./config";
import {
  mapEvent, mapRegistrationResult, mapTicket, registrationParams,
  type EventRow, type RegistrationResultRow, type TicketRow,
} from "./mappers";

async function ticketRpc<T>(
  rpc: "register_for_event" | "get_public_ticket",
  params: Record<string, string>,
): Promise<T> {
  if (!supabaseConfig) throw new Error("Supabase is not configured.");
  const { url, key } = supabaseConfig;
  const response = await fetch(new URL(`/rest/v1/rpc/${rpc}`, url), {
    method: "POST",
    cache: "no-store",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Supabase RPC ${rpc} failed (${response.status}).`);
  return response.json();
}

export async function submitRegistration(request: RegistrationRequest) {
  const row = await ticketRpc<RegistrationResultRow>("register_for_event", registrationParams(request));
  return mapRegistrationResult(row);
}

export async function loadTicket(token: string) {
  if (!isTicketAccessToken(token)) return null;
  const row = await ticketRpc<TicketRow | null>("get_public_ticket", { p_access_token: token });
  return row ? mapTicket(row) : null;
}

export async function loadOpenEvents(now: Date): Promise<Event[] | null> {
  if (!supabaseConfig) return null;
  const { url, key } = supabaseConfig;
  try {
    const endpoint = new URL("/rest/v1/events", url);
    endpoint.search = new URLSearchParams({
      select: "id,title,starts_at,venue,description",
      status: "eq.publicado",
      order: "starts_at.asc,id.asc",
      limit: "100",
    }).toString();

    const events: Event[] = [];
    const signal = AbortSignal.timeout(8000);
    let offset = 0;
    while (true) {
      endpoint.searchParams.set("offset", String(offset));
      const response = await fetch(endpoint, { cache: "no-store", headers: { apikey: key }, signal });
      if (!response.ok) return null;

      const page: EventRow[] = await response.json();
      if (page.length === 0) return events;
      events.push(...page.map(mapEvent).filter(event => isRegistrationDay(event.startsAt, now)));
      offset += page.length;
    }
  } catch {
    return null;
  }
}
