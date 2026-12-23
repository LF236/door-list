import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExportAttendee } from "../../../../lib/export/attendees";

type Row = {
  name: string;
  email: string;
  ticket_type_id: string;
  created_at: string;
  tickets: { code: string; status: "valid" | "used" };
};

export async function readActiveAttendees(client: SupabaseClient, eventId: string, signal?: AbortSignal): Promise<ExportAttendee[]> {
  const attendees: ExportAttendee[] = [];
  const pageSize = 500;
  for (;;) {
    const query = client.from("registrations")
      .select("name,email,ticket_type_id,created_at,tickets!inner(code,status)")
      .eq("event_id", eventId).in("tickets.status", ["valid", "used"])
      .order("id").range(attendees.length, attendees.length + pageSize - 1);
    const { data, error } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw error;
    const rows = data as unknown as Row[];
    attendees.push(...rows.map(row => ({
      name: row.name, email: row.email, ticketTypeId: row.ticket_type_id,
      purchasedAt: row.created_at, code: row.tickets.code, status: row.tickets.status,
    })));
    if (rows.length < pageSize) return attendees;
  }
}
