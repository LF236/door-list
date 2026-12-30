import type { SupabaseClient } from "@supabase/supabase-js";
import type { Event, Ticket } from "../events";

export type ScanEvent = Pick<Event, "id" | "title" | "startsAt">;
export type ScanResult =
  | { status: "not_found" }
  | (Pick<Ticket, "attendeeName" | "ticketTypeName"> & { status: "valid" | "used" });

export type ScanMatch = Exclude<ScanResult, { status: "not_found" }> & { registrationId: string };

export async function readScanEvents(client: SupabaseClient, signal: AbortSignal): Promise<ScanEvent[]> {
  const { data, error } = await client.rpc("get_scan_events").abortSignal(signal);
  if (error) throw error;
  return data.map((row: { id: string; title: string; starts_at: string }) => ({
    id: row.id, title: row.title, startsAt: row.starts_at,
  }));
}

export async function checkInTicket(client: SupabaseClient, eventId: string, code: string): Promise<ScanResult> {
  if (!/^[0-9a-f]{32}$/.test(code)) return { status: "not_found" };
  return runScan(client, "check_in_ticket", {
    p_event_id: eventId, p_code: code,
  });
}

export async function checkInRegistration(client: SupabaseClient, eventId: string, registrationId: string) {
  return runScan(client, "check_in_registration", {
    p_event_id: eventId, p_registration_id: registrationId,
  });
}

export async function findScanTicket(client: SupabaseClient, eventId: string, email: string): Promise<ScanMatch | null> {
  const { data, error } = await client.rpc("find_scan_ticket", {
    p_event_id: eventId, p_email: email.trim().toLowerCase(),
  }).abortSignal(AbortSignal.timeout(10000));
  if (error) throw error;
  const result = mapScanResult(data);
  if (result.status === "not_found") return null;
  return { ...result, registrationId: data.registration_id };
}

async function runScan(client: SupabaseClient, action: "check_in_ticket" | "check_in_registration", args: Record<string, string>) {
  const { data, error } = await client.rpc(action, args).abortSignal(AbortSignal.timeout(10000));
  if (error) throw error;
  return mapScanResult(data);
}

function mapScanResult(data: { status: string; attendee_name: string; ticket_name: string }): ScanResult {
  if (data?.status === "not_found") return { status: "not_found" };
  if (data?.status !== "valid" && data?.status !== "used") throw new Error("Unknown check-in result.");
  return { status: data.status, attendeeName: data.attendee_name, ticketTypeName: data.ticket_name };
}
