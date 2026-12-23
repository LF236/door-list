"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { EventStage } from "../../../../components/event-stage";
import { Arrow, EventFacts, LoadingStatus, StatePanel } from "../../../ui/event-presentation";
import { isTicketAccessToken, ticketPath } from "../../../../lib/ticket-access";
import type { PublicRegistrationEvent } from "../../../../lib/events";
import { formatNumber } from "../../../../lib/format";
import type { ApiError, RegistrationRequest, RegistrationResponse } from "../../../../lib/registration";
import { createPublicRegistrationClient, readRegistrationEvent } from "../../../../lib/supabase/browser";

type EventRead =
  | { status: "loading" }
  | { status: "error" }
  | { status: "unavailable" }
  | { status: "ready"; event: PublicRegistrationEvent };

const supabase = createPublicRegistrationClient();

const registrationFailed = "No pudimos comprobar si se completó el registro. Intenta de nuevo con el mismo correo.";
const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

function availabilityLabel(count: number) {
  return `${formatNumber(count)} ${count === 1 ? "entrada disponible" : "entradas disponibles"}`;
}

export default function Registration({ eventId }: { eventId: string }) {
  const [read, setRead] = useState<EventRead>({ status: "loading" });
  const [ticketTypeId, setTicketTypeId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmedTicket, setConfirmedTicket] = useState<{
    name: string;
    token: string | null;
    emailSent: boolean;
  } | null>(null);
  const [message, setMessage] = useState("");
  const confirmationHeading = useRef<HTMLHeadingElement>(null);

  const loadEvent = useCallback(async (signal?: AbortSignal) => {
    setRead({ status: "loading" });
    if (!supabase) {
      setRead({ status: "error" });
      return;
    }

    try {
      const { event, error } = await readRegistrationEvent(supabase, eventId, signal);
      if (signal?.aborted) return;
      if (error) {
        setRead({ status: "error" });
      } else {
        setRead(event ? { status: "ready", event } : { status: "unavailable" });
      }
    } catch {
      if (!signal?.aborted) setRead({ status: "error" });
    }
  }, [eventId]);

  useEffect(() => {
    const controller = new AbortController();
    void loadEvent(controller.signal);
    return () => controller.abort();
  }, [loadEvent]);

  useEffect(() => {
    if (confirmedTicket) confirmationHeading.current?.focus();
  }, [confirmedTicket]);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || pending || read.status !== "ready") return;
    setMessage("");

    if (!name.trim()) {
      setMessage("Ingresa tu nombre.");
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setMessage("Ingresa un correo electrónico válido.");
      return;
    }
    if (!read.event.ticketTypes.some(ticketType => ticketType.id === ticketTypeId && ticketType.available)) {
      setMessage("Elige un tipo de entrada disponible.");
      return;
    }

    setPending(true);
    try {
      const request: RegistrationRequest = { eventId, ticketTypeId, name: name.trim(), email: email.trim() };
      const response = await fetch("/api/registros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      if (response.ok) {
        const data: RegistrationResponse = await response.json();
        setConfirmedTicket({
          name: data.ticketTypeName,
          token: isTicketAccessToken(data.ticketAccessToken) ? data.ticketAccessToken : null,
          emailSent: data.emailSent,
        });
        return;
      }

      const failure: ApiError = await response.json();
      switch (failure.error) {
        case "duplicate_email":
          setMessage("Este correo ya está registrado para el evento.");
          break;
        case "ticket_unavailable":
          setTicketTypeId("");
          setMessage("La entrada que elegiste ya no está disponible. Puedes elegir otra si hay cupo.");
          await loadEvent();
          break;
        case "event_unavailable":
          setRead({ status: "unavailable" });
          break;
        case "invalid_name":
          setMessage("Ingresa un nombre de hasta 120 caracteres.");
          break;
        case "invalid_email":
          setMessage("Ingresa un correo electrónico válido.");
          break;
        case "retry":
          setMessage("La disponibilidad se está actualizando. Intenta de nuevo.");
          break;
        default:
          setMessage(registrationFailed);
      }
    } catch {
      setMessage(registrationFailed);
    } finally {
      setPending(false);
    }
  }

  if (read.status === "loading") {
    return (
      <LoadingStatus label="Cargando disponibilidad…">
        <div className="registration-grid">
          <EventStage contentClassName="grid gap-6">
            <span className="skeleton-block h-12 w-4/5" />
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1].map(fact => <div key={fact} className="grid gap-1">
                <span className="skeleton-block h-5 w-32" />
                <span className="skeleton-block h-6 w-4/5" />
              </div>)}
            </div>
          </EventStage>
          <div className="sheet">
            <div className="panel-heading grid gap-3">
              <span className="skeleton-block h-7 w-32" />
              <span className="skeleton-block h-7 w-44" />
            </div>
            <div className="panel-body grid gap-4">
              {[0, 1, 2].map(field => <div key={field} className="grid gap-1.5">
                <span className="skeleton-block h-5 w-28" />
                <span className="skeleton-block h-11" />
              </div>)}
              <span className="skeleton-block h-11" />
            </div>
          </div>
        </div>
      </LoadingStatus>
    );
  }

  if (read.status === "unavailable") {
    return <StatePanel heading="h1" title="Evento no disponible" description="El registro para este evento está cerrado." />;
  }

  if (read.status === "error") {
    return (
      <StatePanel heading="h1" title="No pudimos cargar la disponibilidad" alert>
        <button type="button" className="button button-secondary" onClick={() => void loadEvent()}>Reintentar</button>
      </StatePanel>
    );
  }

  const event = read.event;
  const hasAvailableTicketTypes = event.ticketTypes.some(ticketType => ticketType.available);
  const totalRemaining = event.ticketTypes.reduce<number | null>((total, ticketType) => {
    return total === null || ticketType.remaining === undefined ? null : total + ticketType.remaining;
  }, 0);

  return (
    <article className="registration-grid">
      <EventStage className="view-enter" contentClassName="grid gap-6">
        <h1 className="stage-title">{event.title}</h1>
        <EventFacts startsAt={event.startsAt} venue={event.venue} />
        {event.description && (
          <p className="stage-meta max-w-prose whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">{event.description}</p>
        )}
      </EventStage>

      <section className="sheet" aria-labelledby="registration-title">
        {confirmedTicket !== null ? (
          <div className="panel-body feedback-enter">
            <div role="status" className="feedback feedback-success">
              <h2 id="registration-title" ref={confirmationHeading} tabIndex={-1} className="section-title">Registro confirmado</h2>
              <p className="mt-3 [overflow-wrap:anywhere]">Tu entrada es <strong>{confirmedTicket.name}</strong>.</p>
            </div>
            {confirmedTicket.token ? (
              <>
                <a href={ticketPath(confirmedTicket.token)} className="button mt-5">
                  Ver mi entrada <Arrow />
                </a>
                <p className="mt-3 text-sm text-muted">
                  {confirmedTicket.emailSent
                    ? "Enviamos el QR al correo que ingresaste."
                    : "No pudimos confirmar el envío del correo. Abre y guarda tu entrada para mostrarla el día del evento."}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">Contacta al organizador para obtener tu entrada.</p>
            )}
          </div>
        ) : hasAvailableTicketTypes ? (
          <form onSubmit={register} aria-busy={pending}>
            <div className="panel-heading">
              <h2 id="registration-title" className="section-title">Regístrate</h2>
              {totalRemaining !== null && <p className="status-label status-positive mt-3 tabular-nums">{availabilityLabel(totalRemaining)}</p>}
            </div>
            <div className="panel-body">
              <fieldset disabled={pending} className="grid min-w-0 gap-4">
                <label className="field-label">
                  Tipo de entrada
                  <select required className="field" value={ticketTypeId} onChange={e => setTicketTypeId(e.target.value)}>
                    <option value="" disabled>Elige tu entrada</option>
                    {event.ticketTypes.map(ticketType => (
                      <option key={ticketType.id} value={ticketType.id} disabled={!ticketType.available}>
                        {ticketType.name}
                        {!ticketType.available ? " · Agotada" : ticketType.remaining !== undefined && ` · ${availabilityLabel(ticketType.remaining)}`}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  Nombre
                  <input required autoComplete="name" maxLength={120} className="field" value={name} onChange={e => setName(e.target.value)} />
                </label>
                <label className="field-label">
                  Correo electrónico
                  <input required type="email" autoComplete="email" maxLength={254} className="field" value={email} onChange={e => setEmail(e.target.value)} />
                </label>
                <button className="button" type="submit">{pending ? "Registrando…" : "Registrarme"} <Arrow /></button>
              </fieldset>
              {pending && <p role="status" className="sr-only">Registrando…</p>}
              {message && <p role="alert" className="feedback feedback-error feedback-enter mt-4 text-sm">{message}</p>}
            </div>
          </form>
        ) : (
          <>
            <div className="panel-heading"><h2 id="registration-title" className="section-title">Registro</h2></div>
            <div className="panel-body">
              <p role="status" className="status-label status-negative tabular-nums">
                {totalRemaining === null ? "Ya no quedan entradas disponibles" : availabilityLabel(totalRemaining)}
              </p>
              {message && <p role="alert" className="feedback feedback-error feedback-enter mt-4 text-sm">{message}</p>}
            </div>
          </>
        )}
      </section>
    </article>
  );
}
