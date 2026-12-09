import qrcode from "qrcode-generator";
import { isTicketAccessToken } from "./ticket-access";

export type Ticket = {
  code: string;
  status: "valid" | "used" | "revoked";
  attendee_name: string;
  attendee_email: string;
  event_title: string;
  starts_at: string;
  venue: string;
  ticket_name: string;
};

export async function ticketRpc<T>(
  rpc: "register_for_event" | "get_public_ticket",
  params: Record<string, string>,
): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase no está configurado.");

  const response = await fetch(new URL(`/rest/v1/rpc/${rpc}`, url), {
    method: "POST",
    cache: "no-store",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Falló ${rpc} (${response.status}).`);
  return response.json();
}

export async function loadTicket(token: string): Promise<Ticket | null> {
  if (!isTicketAccessToken(token)) return null;
  return ticketRpc<Ticket | null>("get_public_ticket", { p_access_token: token });
}

export function ticketQr(code: string) {
  const qr = qrcode(0, "M");
  qr.addData(code);
  qr.make();
  const cellSize = 6;
  const quietZone = 4 * cellSize;
  return {
    dataUrl: qr.createDataURL(cellSize, quietZone),
    size: qr.getModuleCount() * cellSize + quietZone * 2,
  };
}
