import type { Metadata } from "next";
import Link from "next/link";
import { formatEventDate } from "../../event-registration";
import { ticketPath } from "../../ticket-access";
import { loadTicket, ticketQr, type Ticket } from "../../ticket-server";

const ticketStates = {
  valid: { label: "Válida", style: "bg-emerald-100 text-emerald-950" },
  used: { label: "Usada", style: "bg-slate-200 text-slate-950" },
  revoked: { label: "Revocada", style: "bg-rose-100 text-rose-950" },
};

export const metadata: Metadata = {
  title: "Tu entrada | Door List",
  robots: { index: false, follow: false },
};

export default async function TicketPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const ticket = await loadTicket(token).catch(() => undefined);

  return (
    <div className="mx-auto min-h-svh max-w-5xl px-6 py-8 sm:px-10">
      <header>
        <Link href="/" className="text-xl font-bold tracking-tight">door list.</Link>
      </header>
      <main className="py-12 sm:py-20">
        {ticket ? <TicketDetails ticket={ticket} /> : (
          <section className="ticket rounded-3xl bg-white p-7 sm:p-10">
            {ticket === null ? (
              <>
                <h1 className="text-3xl font-bold">Entrada no disponible</h1>
                <p className="mt-3 text-muted">Revisa que el enlace esté completo.</p>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-bold">No pudimos cargar la entrada</h1>
                <a className="mt-4 inline-block font-semibold underline" href={ticketPath(token)}>
                  Reintentar
                </a>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function TicketDetails({ ticket }: { ticket: Ticket }) {
  const status = ticketStates[ticket.status];
  const qr = ticketQr(ticket.code);

  return (
    <article className="ticket grid overflow-hidden rounded-3xl bg-white md:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="p-7 sm:p-12">
        <p className="text-sm font-semibold text-muted">{ticket.ticket_name}</p>
        <h1 className="mt-2 break-words text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          {ticket.event_title}
        </h1>
        <dl className="mt-8 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted">Asistente</dt>
            <dd className="mt-1 break-words font-semibold">{ticket.attendee_name}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Correo electrónico</dt>
            <dd className="mt-1 break-words font-semibold">{ticket.attendee_email}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Fecha y hora (UTC−06:00)</dt>
            <dd className="mt-1 font-semibold">
              <time dateTime={ticket.starts_at}>{formatEventDate(ticket.starts_at)}</time>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Lugar</dt>
            <dd className="mt-1 break-words font-semibold">{ticket.venue}</dd>
          </div>
        </dl>
      </div>
      <div className="grid justify-items-center gap-4 border-t-2 border-dashed border-perforation bg-stub p-7 text-center md:self-stretch md:border-l-2 md:border-t-0">
        <p className="text-sm font-semibold">
          Estado <span className={`ml-1 rounded-full px-3 py-1 ${status.style}`}>{status.label}</span>
        </p>
        <img
          src={qr.dataUrl}
          width={qr.size}
          height={qr.size}
          alt="Código QR de la entrada"
          className="h-auto max-w-full rounded-lg"
        />
        <p className="text-xs text-muted">
          Código de entrada <code className="mt-1 block break-all text-ink">{ticket.code}</code>
        </p>
      </div>
    </article>
  );
}
