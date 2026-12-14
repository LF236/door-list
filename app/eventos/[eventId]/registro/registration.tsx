"use client";

import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Arrow, EventFacts, LoadingStatus, PortalArt, StatePanel } from "../../../ui/event-presentation";
import { isTicketAccessToken, ticketPath } from "../../../ticket-access";
import { registerForEvent } from "./actions";

type TicketType = { id: string; name: string; available: boolean; remaining?: number };
type PublicEvent = {
  title: string;
  description: string;
  starts_at: string;
  venue: string;
  ticket_types: TicketType[];
};
type EventRead =
  | { status: "loading" }
  | { status: "error" }
  | { status: "unavailable" }
  | { status: "ready"; event: PublicEvent };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key, {
  auth: {
    storageKey: "door-list-public-registration",
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
  global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
}) : null;

const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

function availabilityLabel(count: number) {
  return `${count.toLocaleString("es-MX")} ${count === 1 ? "entrada disponible" : "entradas disponibles"}`;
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
      const request = supabase.rpc("get_public_registration_event", { p_event_id: eventId });
      const { data, error } = await (signal ? request.abortSignal(signal) : request);
      if (signal?.aborted) return;
      if (error) {
        setRead({ status: "error" });
      } else {
        setRead(data ? { status: "ready", event: data as PublicEvent } : { status: "unavailable" });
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
    if (!read.event.ticket_types.some(ticketType => ticketType.id === ticketTypeId && ticketType.available)) {
      setMessage("Elige un tipo de entrada disponible.");
      return;
    }

    setPending(true);
    try {
      const data = await registerForEvent(eventId, ticketTypeId, name.trim(), email.trim());
      switch (data.status) {
        case "confirmed":
          setConfirmedTicket({
            name: data.ticket_name,
            token: isTicketAccessToken(data.ticket_access_token) ? data.ticket_access_token : null,
            emailSent: data.emailSent,
          });
          break;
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
          setMessage("No pudimos comprobar si se completó el registro. Intenta de nuevo con el mismo correo.");
      }
    } catch {
      setMessage("No pudimos comprobar si se completó el registro. Intenta de nuevo con el mismo correo.");
    } finally {
      setPending(false);
    }
  }

  if (read.status === "loading") {
    return (
      <LoadingStatus label="Cargando disponibilidad…">
        <div className="registration-grid">
          <div className="event-stage"><PortalArt /><div className="stage-content">
            <span className="skeleton-block h-12 w-4/5" />
            <span className="skeleton-block mt-6 h-6 w-3/5" />
            <span className="skeleton-block mt-6 h-5 w-full" />
          </div></div>
          <div className="form-panel grid gap-4">
            <span className="skeleton-block h-7 w-32" />
            <span className="skeleton-block h-11" />
            <span className="skeleton-block h-11" />
            <span className="skeleton-block h-11" />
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
      <StatePanel heading="h1" title="No pudimos cargar la disponibilidad">
        <button type="button" className="button" onClick={() => void loadEvent()}>Reintentar</button>
      </StatePanel>
    );
  }

  const event = read.event;
  const hasAvailableTicketTypes = event.ticket_types.some(ticketType => ticketType.available);
  const totalRemaining = event.ticket_types.reduce<number | null>((total, ticketType) => {
    return total === null || ticketType.remaining === undefined ? null : total + ticketType.remaining;
  }, 0);

  return (
    <article className="registration-grid">
      <div className="event-stage view-enter">
        <PortalArt />
        <div className="stage-content">
          <h1 className="stage-title">{event.title}</h1>
          <div className="mt-6"><EventFacts startsAt={event.starts_at} venue={event.venue} /></div>
          {event.description && (
            <p className="stage-meta mt-5 max-w-prose whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">{event.description}</p>
          )}
        </div>
      </div>

      <div className="form-panel">
        {confirmedTicket !== null ? (
          <div className="feedback-enter">
            <div role="status" className="feedback feedback-success">
              <h2 ref={confirmationHeading} tabIndex={-1} className="section-title">Registro confirmado</h2>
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
            <h2 className="section-title">Regístrate</h2>
            {totalRemaining !== null && <p className="status-label status-positive mt-3 tabular-nums">{availabilityLabel(totalRemaining)}</p>}
            <fieldset disabled={pending} className="mt-5 grid min-w-0 gap-4">
              <label className="field-label">
                Tipo de entrada
                <select required className="field" value={ticketTypeId} onChange={e => setTicketTypeId(e.target.value)}>
                  <option value="" disabled>Elige tu entrada</option>
                  {event.ticket_types.map(ticketType => (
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
              <button className="button" type="submit">{pending ? "Registrando…" : "Registrarme"}</button>
            </fieldset>
            {pending && <p role="status" className="sr-only">Registrando…</p>}
            {message && <p role="alert" className="feedback feedback-error feedback-enter mt-4 text-sm">{message}</p>}
          </form>
        ) : (
          <h2 role="status" className="text-xl font-bold">
            {totalRemaining === null ? "Ya no quedan entradas disponibles" : availabilityLabel(totalRemaining)}
          </h2>
        )}
      </div>
    </article>
  );
}
