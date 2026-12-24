import type { PublicEvent } from "../events";
import type { RegistrationRequest } from "../registration";
import { isTicketAccessToken } from "../ticket-access";
import { supabaseConfig } from "./config";
import {
  mapPublicEvent, mapRegistrationResult, mapTicket, registrationParams,
  type PublicEventRow, type RegistrationResultRow, type TicketRow,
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

export async function loadOpenEvents(): Promise<PublicEvent[] | null> {
  if (!supabaseConfig) return null;
  const { url, key } = supabaseConfig;
  try {
    const endpoint = new URL("/rest/v1/rpc/get_public_open_events", url);
    const response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;

    const rows: PublicEventRow[] = await response.json();
    return rows.map(mapPublicEvent);
  } catch {
    return null;
  }
}
