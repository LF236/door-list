import type { SupabaseClient } from "@supabase/supabase-js";
import type { Event, Ticket } from "../events";

export type ScanEvent = Pick<Event, "id" | "title" | "startsAt">;
export type ScanResult =
  | { status: "not_found" }
  | (Pick<Ticket, "attendeeName" | "ticketTypeName"> & { status: "valid" | "used" });

export async function readScanEvents(client: SupabaseClient, signal: AbortSignal): Promise<ScanEvent[]> {
  const { data, error } = await client.rpc("get_scan_events").abortSignal(signal);
  if (error) throw error;
  return data.map((row: { id: string; title: string; starts_at: string }) => ({
    id: row.id, title: row.title, startsAt: row.starts_at,
  }));
}

export async function checkInTicket(client: SupabaseClient, eventId: string, code: string): Promise<ScanResult> {
  if (!/^[0-9a-f]{32}$/.test(code)) return { status: "not_found" };
  const { data, error } = await client.rpc("check_in_ticket", {
    p_event_id: eventId, p_code: code,
  }).abortSignal(AbortSignal.timeout(10000));
  if (error) throw error;
  if (data?.status === "not_found") return { status: "not_found" };
  if (data?.status !== "valid" && data?.status !== "used") throw new Error("Unknown check-in result.");
  return { status: data.status, attendeeName: data.attendee_name, ticketTypeName: data.ticket_name };
}
