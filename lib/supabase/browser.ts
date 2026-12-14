import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";
import {
  eventPayload, newTicketTypePayload, mapOrganizerEvent, mapRegistrationCounts, mapRegistrationEvent, ticketTypePayload,
  type RegistrationCountsRow, type RegistrationEventRow,
} from "./mappers";
import type { OrganizerEvent, RegistrationCounts } from "../events";

export function createOrganizerClient() {
  return supabaseConfig ? createClient(supabaseConfig.url, supabaseConfig.key) : null;
}

export function createPublicRegistrationClient() {
  return supabaseConfig ? createClient(supabaseConfig.url, supabaseConfig.key, {
    auth: {
      storageKey: "door-list-public-registration",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  }) : null;
}

type Client = NonNullable<ReturnType<typeof createOrganizerClient>>;

export async function readRegistrationEvent(client: Client, eventId: string, signal?: AbortSignal) {
  const request = client.rpc("get_public_registration_event", { p_event_id: eventId });
  const { data, error } = await (signal ? request.abortSignal(signal) : request);
  return { error, event: !error && data ? mapRegistrationEvent(data as RegistrationEventRow) : null };
}

export async function readOrganizerEvents(client: Client, ownerId: string, signal: AbortSignal) {
  const { data, error } = await client.from("events")
    .select("id,title,description,starts_at,venue,status,max_capacity,ticket_types(id,name,max_capacity)")
    .eq("owner_id", ownerId).order("starts_at").abortSignal(signal);
  return { error, events: !error && data ? data.map(mapOrganizerEvent) : [] };
}

export async function readRegistrationCounts(client: Client, eventIds: string[], signal: AbortSignal) {
  const { data, error } = await client.rpc("get_organizer_registration_counts", {
    p_event_ids: eventIds,
  }).abortSignal(signal);
  const counts: Partial<Record<string, RegistrationCounts>> = {};
  if (!error && data) {
    for (const [id, row] of Object.entries(data as Record<string, RegistrationCountsRow>)) {
      counts[id] = mapRegistrationCounts(row);
    }
  }
  return counts;
}

export function persistEvent(client: Client, event: Omit<OrganizerEvent, "id" | "ticketTypes">, id: string | null) {
  const payload = eventPayload(event);
  return id ? client.from("events").update(payload).eq("id", id) : client.from("events").insert(payload);
}

export function persistTicketType(client: Client, eventId: string, name: string, maxCapacity: number, id: string | null) {
  return id ? client.from("ticket_types").update(ticketTypePayload(name, maxCapacity)).eq("id", id)
    : client.from("ticket_types").insert(newTicketTypePayload(eventId, name, maxCapacity));
}

export function removeEvent(client: Client, id: string) {
  return client.from("events").delete().eq("id", id);
}

export function removeTicketType(client: Client, id: string) {
  return client.from("ticket_types").delete().eq("id", id);
}
