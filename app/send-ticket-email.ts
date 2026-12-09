import { createHash } from "node:crypto";
import { formatEventDate } from "./event-registration";
import { ticketQr, type Ticket } from "./ticket-server";

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendTicketEmail(ticket: Ticket, token: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("Resend no está configurado.");

  const date = `${formatEventDate(ticket.starts_at)} (UTC−06:00)`;
  const qr = ticketQr(ticket.code);
  const imageId = "door-list-qr";
  const body = JSON.stringify({
    from,
    to: [ticket.attendee_email],
    subject: `Tu entrada para ${ticket.event_title.replace(/[\r\n]+/g, " ").trim()}`,
    html: `<div lang="es" style="font-family:Arial,sans-serif;color:#173b70">
      <h1>${escapeHtml(ticket.event_title)}</h1>
      <p><strong>Fecha y hora:</strong> ${escapeHtml(date)}<br>
      <strong>Lugar:</strong> ${escapeHtml(ticket.venue)}<br>
      <strong>Entrada:</strong> ${escapeHtml(ticket.ticket_name)}</p>
      <p>Muestra este código QR al llegar.</p>
      <img src="cid:${imageId}" alt="Código QR de la entrada" width="${qr.size}" height="${qr.size}">
      <p>Código de entrada: <code>${escapeHtml(ticket.code)}</code></p>
    </div>`,
    text: [
      ticket.event_title,
      `Fecha y hora: ${date}`,
      `Lugar: ${ticket.venue}`,
      `Entrada: ${ticket.ticket_name}`,
      `Código de entrada: ${ticket.code}`,
    ].join("\n"),
    attachments: [{
      filename: "entrada-qr.gif",
      content: qr.dataUrl.slice("data:image/gif;base64,".length),
      content_type: "image/gif",
      content_id: imageId,
    }],
  });

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "Idempotency-Key": `ticket-email/${createHash("sha256").update(token).digest("hex")}`,
  };

  // A timeout may happen after Resend accepts the email. Keep the payload and key
  // identical on the retry so the attendee receives only one message.
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      cache: "no-store",
      headers,
      body,
      signal: AbortSignal.timeout(4000),
    }).catch(() => null);

    if (response?.ok) return;
    if (attempt === 1 || (response && response.status < 500 && response.status !== 408)) {
      throw new Error(`Falló el envío de Resend (${response?.status ?? "sin respuesta"}).`);
    }
  }
}
