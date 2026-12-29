import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";
import {
  eventPayload, newTicketTypePayload, mapOrganizerEvent, mapRegistration, mapRegistrationCounts, mapRegistrationEvent, ticketTypePayload,
  type RegistrationCountsRow, type RegistrationEventRow,
} from "./mappers";
import type { OrganizerEvent } from "../events";

export function createOrganizerClient() {
  return supabaseConfig ? createClient(supabaseConfig.url, supabaseConfig.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  }) : null;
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

function organizerEventsQuery(client: Client, ownerId: string) {
  return client.from("events")
    .select("id,title,description,starts_at,venue,status,max_capacity,ticket_types(id,name,max_capacity)")
    .eq("owner_id", ownerId);
}

export async function readOrganizerEvents(client: Client, ownerId: string, signal: AbortSignal) {
  const pageSize = 100;
  const events: OrganizerEvent[] = [];
  while (!signal.aborted) {
    const { data, error } = await organizerEventsQuery(client, ownerId)
      .order("starts_at").order("id").range(events.length, events.length + pageSize - 1).abortSignal(signal);
    if (error) return { error, events: [] };
    if (data.length === 0) break;
    events.push(...data.map(mapOrganizerEvent));
  }
  return { error: null, events };
}

export async function readOrganizerEvent(client: Client, ownerId: string, eventId: string, signal: AbortSignal) {
  const { data, error } = await organizerEventsQuery(client, ownerId)
    .eq("id", eventId).abortSignal(signal).maybeSingle();
  return { error, event: !error && data ? mapOrganizerEvent(data) : null };
}

export const organizerRegistrationsPageSize = 50;

export async function readOrganizerRegistrations(client: Client, eventId: string, page: number, signal: AbortSignal) {
  const start = page * organizerRegistrationsPageSize;
  const { data, error, count } = await client.from("registrations")
    .select("id,name,email,ticket_type_id,tickets(status)", { count: "exact" }).eq("event_id", eventId)
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(start, start + organizerRegistrationsPageSize - 1).abortSignal(signal);
  if (error || count === null) throw error ?? new Error("Missing registration count.");
  return { registrations: data.map(mapRegistration), total: count };
}

export async function readRegistrationCounts(client: Client, eventIds: string[], signal: AbortSignal) {
  try {
    const { data, error } = await client.rpc("get_organizer_registration_counts", {
      p_event_ids: eventIds,
    }).abortSignal(signal);
    if (error || !data) return {};
    return Object.fromEntries(
      Object.entries(data as Record<string, RegistrationCountsRow>)
        .map(([id, row]) => [id, mapRegistrationCounts(row)]),
    );
  } catch {
    return {};
  }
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
