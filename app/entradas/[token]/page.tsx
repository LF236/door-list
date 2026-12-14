import type { Metadata } from "next";
import { Suspense } from "react";
import { AppFrame } from "../../ui/app-frame";
import { EventFacts, LoadingStatus, PortalArt, StatePanel } from "../../ui/event-presentation";
import { ticketPath } from "../../../lib/ticket-access";
import { loadTicket } from "../../../lib/supabase/server";
import { ticketQr } from "../../../lib/ticket-qr";

const ticketStates = {
  valid: { label: "Válida", style: "status-positive" },
  used: { label: "Usada", style: "" },
  revoked: { label: "Revocada", style: "status-negative" },
};

export const metadata: Metadata = {
  title: "Tu entrada | Door List",
  robots: { index: false, follow: false },
};

export default function TicketPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <AppFrame>
      <Suspense fallback={<TicketSkeleton />}>
        <TicketContent params={params} />
      </Suspense>
    </AppFrame>
  );
}

async function TicketContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ticket = await loadTicket(token).catch(() => undefined);

  if (ticket === null) {
    return <StatePanel heading="h1" title="Entrada no disponible" description="Revisa que el enlace esté completo." />;
  }

  if (!ticket) {
    return (
      <StatePanel heading="h1" title="No pudimos cargar la entrada">
        <a className="button" href={ticketPath(token)}>Reintentar</a>
      </StatePanel>
    );
  }

  const status = ticketStates[ticket.status];
  const qr = ticketQr(ticket.code);

  return (
    <article className="pass view-enter" aria-labelledby="ticket-title">
      <header className="event-stage pass-heading">
        <PortalArt />
        <div className="relative">
          <p className="stage-meta mb-2 font-medium [overflow-wrap:anywhere]">{ticket.ticketTypeName}</p>
          <h1 id="ticket-title" className="stage-title text-[clamp(2rem,6vw,4.25rem)]">{ticket.eventTitle}</h1>
        </div>
      </header>
      <div className="pass-scan">
        <p className={`status-label ${status.style}`}><span className="sr-only">Estado de la entrada </span>{status.label}</p>
        <img src={qr.dataUrl} width={qr.size} height={qr.size} alt="Código QR de la entrada" className="h-auto max-w-full bg-paper" />
        <p className="min-w-0 text-sm text-muted">
          Código de entrada <code className="pass-code mt-1 block">{ticket.code}</code>
        </p>
      </div>
      <div className="pass-details">
        <h2 className="section-title">Datos de la entrada</h2>
        <dl className="event-facts mt-5">
          <div><dt>Asistente</dt><dd>{ticket.attendeeName}</dd></div>
          <div><dt>Correo electrónico</dt><dd>{ticket.attendeeEmail}</dd></div>
        </dl>
        <div className="mt-5 border-t border-line pt-5"><EventFacts startsAt={ticket.startsAt} venue={ticket.venue} /></div>
      </div>
    </article>
  );
}

function TicketSkeleton() {
  return (
    <LoadingStatus label="Cargando entrada…">
      <div className="pass">
        <div className="event-stage pass-heading">
          <span className="skeleton-block h-4 w-24" />
          <span className="skeleton-block mt-4 h-12 w-4/5 max-w-md" />
        </div>
        <div className="pass-scan"><span className="skeleton-block aspect-square w-48 max-w-full bg-paper" /></div>
        <div className="pass-details">
          <span className="skeleton-block h-6 w-1/2" />
          <span className="skeleton-block mt-5 h-16 w-full" />
        </div>
      </div>
    </LoadingStatus>
  );
}
