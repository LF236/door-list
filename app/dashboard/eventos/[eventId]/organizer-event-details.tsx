"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EventStage } from "../../../../components/event-stage";
import type { OrganizerEvent, RegistrationCounts } from "../../../../lib/events";
import { attendeesCsv, attendeesFilename } from "../../../../lib/export/attendees";
import { readActiveAttendees } from "./attendee-data";
import { formatNumber } from "../../../../lib/format";
import type { Registration } from "../../../../lib/registration";
import {
  organizerRegistrationsPageSize, readOrganizerEvent, readOrganizerRegistrations,
} from "../../../../lib/supabase/browser";
import { Arrow, EventFacts, LoadingStatus, StatePanel } from "../../../ui/event-presentation";
import { useOrganizerSession } from "../../organizer-session";

const stageLayout = "grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto] lg:gap-10";

export default function OrganizerEventDetails({ eventId }: { eventId: string | null }) {
  const { client, session } = useOrganizerSession();
  const ownerId = session.user.id;
  const [event, setEvent] = useState<OrganizerEvent | null | undefined>(undefined);
  const [eventError, setEventError] = useState(false);
  const [counts, setCounts] = useState<(RegistrationCounts & { checkedIn: number }) | null | undefined>(undefined);
  const [loadVersion, setLoadVersion] = useState(0);
  const [countsVersion, setCountsVersion] = useState(0);

  useEffect(() => {
    if (!eventId) return;
    const id = eventId;
    const request = new AbortController();
    const { signal } = request;

    async function loadEvent() {
      try {
        const { event, error } = await readOrganizerEvent(client, ownerId, id, signal);
        if (signal.aborted) return;
        if (error) throw error;
        setEvent(event);
      } catch {
        if (!signal.aborted) setEventError(true);
      }
    }

    void loadEvent();
    return () => request.abort();
  }, [client, eventId, loadVersion, ownerId]);

  useEffect(() => {
    if (!eventId || !event) return;
    const id = eventId;
    const request = new AbortController();
    const { signal } = request;

    async function loadCounts() {
      try {
        const attendees = await readActiveAttendees(client, id, signal);
        const byTicketType: RegistrationCounts["byTicketType"] = {};
        for (const attendee of attendees) byTicketType[attendee.ticketTypeId] = (byTicketType[attendee.ticketTypeId] ?? 0) + 1;
        if (!signal.aborted) setCounts({
          total: attendees.length, byTicketType,
          checkedIn: attendees.filter(attendee => attendee.status === "used").length,
        });
      } catch {
        if (!signal.aborted) setCounts(null);
      }
    }

    void loadCounts();
    return () => request.abort();
  }, [client, countsVersion, event, eventId]);

  useEffect(() => {
    if (event) document.title = `${event.title} | Detalle del evento | Door List`;
  }, [event]);

  useEffect(() => {
    function refreshAttendance() {
      if (document.visibilityState === "visible") setCountsVersion(version => version + 1);
    }

    document.addEventListener("visibilitychange", refreshAttendance);
    return () => document.removeEventListener("visibilitychange", refreshAttendance);
  }, []);

  function retryEvent() {
    setEventError(false);
    setLoadVersion(version => version + 1);
  }

  function retryCounts() {
    setCounts(undefined);
    setCountsVersion(version => version + 1);
  }

  return (
    <>
      <Link href="/dashboard" className="action-link mb-4 -ml-2 w-fit sm:mb-6">
        <Arrow className="rotate-180" /> Tus eventos
      </Link>
      {eventId === null || event === null ? (
        <StatePanel heading="h1" title="Evento no disponible" />
      ) : eventError ? (
        <StatePanel heading="h1" title="No pudimos cargar el evento" alert>
          <button type="button" className="button button-secondary" onClick={retryEvent}>Reintentar</button>
        </StatePanel>
      ) : event === undefined ? (
        <EventDetailsSkeleton />
      ) : (
        <div className="grid gap-6 view-enter">
          <EventStage contentClassName={stageLayout}>
          <div className="grid justify-items-start gap-5">
            <span className={`status-label ${event.status === "publicado" ? "status-positive" : ""}`}>
              {event.status === "publicado" ? "Publicado" : event.status === "borrador" ? "Borrador" : "Estado no disponible"}
            </span>
            <h1 className="stage-title max-w-[24ch]">{event.title}</h1>
            <EventFacts startsAt={event.startsAt} venue={event.venue} />
          </div>
          <dl className="grid content-end gap-2 border-t border-stage-muted/30 pt-4 md:min-w-44 md:border-t-0 md:border-l md:pt-0 md:pl-6">
            <dt className="text-sm font-medium text-stage-muted">Registros confirmados</dt>
            <dd aria-live="polite" className="font-semibold tabular-nums text-admit">
              {counts === undefined ? (
                <span className="text-sm">Cargando…</span>
              ) : counts === null ? (
                <span className="text-sm">No disponible</span>
              ) : (
                <span className="text-4xl leading-none tracking-tight sm:text-5xl">{formatNumber(counts.total)}</span>
              )}
            </dd>
            {counts && <>
              <dt className="mt-2 text-sm font-medium text-stage-muted">Check-ins</dt>
              <dd className="text-3xl font-semibold tabular-nums text-admit">{formatNumber(counts.checkedIn)}</dd>
            </>}
          </dl>
        </EventStage>

          <div className="grid gap-6">
            <div className="flex flex-wrap gap-2">
              {event.status === "publicado" && (
                <Link className="button" href={`/scan?eventId=${event.id}`}>Escanear entradas <Arrow /></Link>
              )}
              <button className="button button-secondary" disabled={counts === undefined} onClick={retryCounts}>
                Actualizar asistencia
              </button>
            </div>
            <AttendeeList event={event} activeAttendeeCount={counts?.total} refreshVersion={countsVersion} />
            <section className="sheet" aria-labelledby="ticket-types">
              <div className="panel-heading"><h2 id="ticket-types" className="section-title">Tipos de entrada</h2></div>
              <div className="panel-body">
                <p className="mb-4 text-sm text-muted">El conteo incluye registros con entrada válida o utilizada.</p>
                {event.ticketTypes.length === 0 ? (
                  <p className="text-sm text-muted">Este evento aún no tiene tipos de entrada.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {[...event.ticketTypes].sort((a, b) => a.name.localeCompare(b.name, "es-MX")).map(ticketType => {
                      const registered = counts ? counts.byTicketType[ticketType.id] ?? 0 : undefined;
                      const capacity: number | null = ticketType.maxCapacity;
                      return (
                        <li key={ticketType.id} className="grid gap-2 py-4 first:pt-0 last:pb-0">
                          <h3 className="font-semibold [overflow-wrap:anywhere]">{ticketType.name}</h3>
                          {registered === undefined ? (
                            <p className="text-sm text-muted">
                              {counts === undefined ? "Cargando registros…" : "Registros no disponibles"} · Aforo {capacity === null ? "sin límite" : formatNumber(capacity)}
                            </p>
                          ) : (
                            <>
                              {capacity !== null && <div role="progressbar" aria-label={`Ocupación de ${ticketType.name}`} aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={Math.min(registered, capacity)} className="h-2 overflow-hidden rounded-full bg-stub">
                                <div
                                  className={`h-full rounded-full ${registered >= capacity ? "bg-stage" : "bg-action"}`}
                                  style={{ width: `${Math.min(registered / capacity, 1) * 100}%` }}
                                />
                              </div>}
                              <p className="text-sm text-muted tabular-nums">
                                {capacity === null ? (
                                  <span className="inline-flex flex-wrap items-baseline gap-x-2 rounded-control bg-stub px-2 py-1">
                                    <strong className="font-semibold text-ink">
                                      {formatNumber(registered)} {registered === 1 ? "registro confirmado" : "registros confirmados"}
                                    </strong>
                                    <span className="text-muted">Aforo sin límite</span>
                                  </span>
                                ) : (
                                  <>
                                    <strong className="font-semibold text-ink">
                                      {formatNumber(registered)} {registered === 1 ? "registro confirmado" : "registros confirmados"}
                                    </strong>
                                    <> de {formatNumber(capacity)} · Faltan {formatNumber(Math.max(0, capacity - registered))}</>
                                  </>
                                )}
                              </p>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {counts === null && event.ticketTypes.length > 0 && (
                  <button type="button" className="action-link mt-3 -ml-2" onClick={retryCounts}>Reintentar conteos</button>
                )}
              </div>
            </section>

          </div>
        </div>
      )}
    </>
  );
}

function AttendeeList({ event, activeAttendeeCount, refreshVersion }: {
  event: OrganizerEvent;
  activeAttendeeCount: number | undefined;
  refreshVersion: number;
}) {
  const { client } = useOrganizerSession();
  const eventId = event.id;
  const [page, setPage] = useState(0);
  const [registrations, setRegistrations] = useState<Registration[] | null>(null);
  const [registrationsPage, setRegistrationsPage] = useState<number | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [loadingPage, setLoadingPage] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const hasAttendees = registrations !== null && registrations.length > 0;
  const pageCount = total === null ? 0 : Math.ceil(total / organizerRegistrationsPageSize);
  const typeNames = new Map(event.ticketTypes.map(ticketType => [ticketType.id, ticketType.name]));

  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;

    void readOrganizerRegistrations(client, eventId, page, signal).then(result => {
      if (signal.aborted) return;
      setRegistrations(result.registrations);
      setRegistrationsPage(page);
      setTotal(result.total);
      setError(false);
      setLoadingPage(false);
    }).catch(() => {
      if (!signal.aborted) {
        setError(true);
        setLoadingPage(false);
      }
    });

    return () => request.abort();
  }, [client, eventId, page, loadVersion, refreshVersion]);

  function changePage(next: number) {
    setError(false);
    setLoadingPage(true);
    setPage(next);
  }

  async function download() {
    setExporting(true);
    setExportError(false);
    try {
      const attendees = await readActiveAttendees(client, eventId);
      const blob = new Blob([attendeesCsv(attendees, typeNames)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = attendeesFilename(event.title, new Date());
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="sheet overflow-hidden" aria-labelledby="registered-attendees">
      <div className="panel-heading">
        <h2 id="registered-attendees" className="section-title">Asistentes registrados</h2>
        {hasAttendees && (
          <button type="button" className="button button-secondary" disabled={exporting} onClick={download}>
            {exporting ? "Preparando…" : "Descargar CSV"}
          </button>
        )}
      </div>
      {hasAttendees && (
        <>
          <p className="px-5 pb-4 text-sm text-muted sm:px-6">
            El CSV incluye asistentes con entrada válida o utilizada{activeAttendeeCount === undefined ? "" : ` (${formatNumber(activeAttendeeCount)})`}, no solo la página visible. Preparar listas grandes puede tardar.
          </p>
          {exportError && <p role="alert" className="panel-body text-sm text-muted">No pudimos descargar la lista. Inténtalo de nuevo.</p>}
        </>
      )}
      {error && (
        <div className="panel-body grid justify-items-start gap-3">
          <p role="alert" className="text-muted">
            {registrations === null
              ? "No pudimos cargar la lista de asistentes. Inténtalo de nuevo."
              : "No pudimos cargar la página solicitada. Se conserva la lista anterior."}
          </p>
          <button type="button" className="button button-secondary" onClick={() => {
            setError(false);
            setLoadVersion(version => version + 1);
          }}>Reintentar</button>
        </div>
      )}
      {registrations === null ? (
        error ? null : <AttendeeRowsSkeleton />
      ) : (
        <table aria-labelledby="registered-attendees" className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-line bg-canvas/65 text-muted">
            <tr>
              <th scope="col" className="w-[62%] px-5 py-3 font-medium sm:w-[30%] sm:px-6">Nombre</th>
              <th scope="col" className="hidden w-[42%] px-3 py-3 font-medium sm:table-cell">Correo</th>
              <th scope="col" className="px-3 py-3 pr-5 font-medium sm:pr-6">Tipo de entrada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {!hasAttendees && (
              <tr>
                <td colSpan={3}>
                  <p className="p-5 text-sm text-muted sm:p-6">
                    Aún no hay asistentes registrados. Cuando alguien se registre, aquí verás su nombre, correo y tipo de entrada.
                  </p>
                </td>
              </tr>
            )}
            {registrations.map(registration => (
              <tr key={registration.id} className="[overflow-wrap:anywhere] hover:bg-canvas/50">
                <th scope="row" className="px-5 py-3 text-left align-top font-semibold sm:px-6">
                  {registration.name}
                  {registration.ticketStatus === "used" && (
                    <span className="mt-1 block w-fit rounded-control bg-success-wash px-2 py-1 text-xs text-success">
                      Check-in realizado
                    </span>
                  )}
                  <span className="mt-1 block font-normal text-muted sm:hidden">{registration.email}</span>
                </th>
                <td className="hidden px-3 py-3 align-top text-muted sm:table-cell">{registration.email}</td>
                <td className="px-3 py-3 pr-5 align-top sm:pr-6">
                  <span className="inline-block rounded-control bg-stub px-2 py-1 text-xs leading-normal font-medium">
                    {typeNames.get(registration.ticketTypeId) ?? "No disponible"}
                  </span>
                  {registration.ticketStatus === "valid" && (
                    <ResendTicket eventId={eventId} registration={registration} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {loadingPage && <p role="status" className="border-t border-line px-5 py-3 text-sm text-muted sm:px-6">Cargando página {formatNumber(page + 1)}…</p>}
      {pageCount > 1 && (
        <nav aria-label="Paginación de asistentes" className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-5 sm:px-6">
          <button type="button" className="button button-secondary" disabled={page === 0} onClick={() => changePage(page - 1)}>Anterior</button>
          <span className="text-sm text-muted tabular-nums">
            {registrationsPage === null ? "Cargando asistentes…" : `Página ${formatNumber(registrationsPage + 1)} de ${formatNumber(pageCount)}`}
          </span>
          <button type="button" className="button button-secondary" disabled={page + 1 >= pageCount} onClick={() => changePage(page + 1)}>Siguiente</button>
        </nav>
      )}
    </section>
  );
}

function ResendTicket({ eventId, registration }: { eventId: string; registration: Registration }) {
  const { session } = useOrganizerSession();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function resend() {
    if (state === "sending") return;
    setState("sending");
    try {
      const response = await fetch(`/api/eventos/${eventId}/registros/${registration.id}/reenviar`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      setState(response.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  const label = state === "sending" ? "Reenviando…" : state === "error" ? "Reintentar" : "Reenviar entrada";
  return (
    <div className="mt-1 grid justify-items-start gap-1">
      <button
        type="button"
        className="action-link px-0 text-left"
        disabled={state === "sending"}
        aria-label={`${label} a ${registration.email}`}
        onClick={resend}
      >
        {label}
      </button>
      {state === "sent" && <p role="status" className="text-success">Entrada reenviada.</p>}
      {state === "error" && <p role="alert" className="text-danger">No pudimos reenviar la entrada.</p>}
    </div>
  );
}

function EventDetailsSkeleton() {
  return (
    <LoadingStatus label="Cargando evento…">
      <div className="grid gap-6">
        <EventStage contentClassName={stageLayout}>
            <div className="grid gap-5">
              <span className="skeleton-block h-6 w-24" />
              <span className="skeleton-block h-10 w-4/5 sm:h-14 sm:max-w-lg" />
              <span className="skeleton-block h-6 w-3/5 sm:max-w-xs" />
            </div>
            <div className="grid gap-2 border-t border-stage-muted/30 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
              <span className="skeleton-block h-5 w-40" />
              <span className="skeleton-block h-10 w-16" />
            </div>
        </EventStage>
        <div className="grid gap-6">
          <div className="sheet">
            <div className="panel-heading">
              <span className="skeleton-block h-6 w-48" />
            </div>
            <AttendeeRowsPlaceholder />
          </div>
          <div className="sheet">
            <div className="panel-heading"><span className="skeleton-block h-6 w-36" /></div>
            <div className="panel-body grid gap-4">
              <span className="skeleton-block h-5 w-28" />
              <span className="skeleton-block h-2 w-full" />
            </div>
          </div>
        </div>
      </div>
    </LoadingStatus>
  );
}

function AttendeeRowsSkeleton() {
  return (
    <LoadingStatus label="Cargando asistentes…">
      <AttendeeRowsPlaceholder />
    </LoadingStatus>
  );
}

function AttendeeRowsPlaceholder() {
  return (
    <div className="divide-y divide-line">
      {[0, 1, 2].map(row => (
        <div key={row} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3 sm:grid-cols-[30%_minmax(0,1fr)_auto] sm:px-6">
          <div className="grid gap-2">
            <span className="skeleton-block h-5 w-4/5 sm:max-w-36" />
            <span className="skeleton-block h-4 w-3/5 sm:hidden" />
          </div>
          <span className="skeleton-block hidden h-5 w-4/5 sm:block" />
          <span className="skeleton-block h-6 w-20" />
        </div>
      ))}
    </div>
  );
}
