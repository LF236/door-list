"use client";

import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { eventTimeZone } from "../../../event-registration";
import { isTicketAccessToken, ticketPath } from "../../../ticket-access";

type Ticket = { id: string; name: string; available: boolean; remaining?: number };
type PublicEvent = {
  title: string;
  description: string;
  starts_at: string;
  venue: string;
  ticket_types: Ticket[];
};
type EventRead =
  | { status: "loading" | "error" | "unavailable" }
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

const eventDate = new Intl.DateTimeFormat("es-MX", {
  timeZone: eventTimeZone,
  dateStyle: "long",
  timeStyle: "short",
});
const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const field = "mt-1 block w-full rounded-xl border border-perforation bg-white px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const button = "rounded-full bg-ink px-6 py-3 font-semibold text-white hover:bg-button-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60";

function availabilityLabel(count: number) {
  return `${count.toLocaleString("es-MX")} ${count === 1 ? "entrada disponible" : "entradas disponibles"}`;
}

export default function Registration({ eventId }: { eventId: string }) {
  const [read, setRead] = useState<EventRead>({ status: "loading" });
  const [ticketId, setTicketId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmedTicket, setConfirmedTicket] = useState<{ name: string; token: string | null } | null>(null);
  const [message, setMessage] = useState("");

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
    if (!read.event.ticket_types.some(ticket => ticket.id === ticketId && ticket.available)) {
      setMessage("Elige un tipo de entrada disponible.");
      return;
    }

    setPending(true);
    try {
      const { data, error } = await supabase.rpc("register_for_event", {
        p_event_id: eventId,
        p_ticket_type_id: ticketId,
        p_name: name.trim(),
        p_email: email.trim(),
      });

      if (error) {
        setMessage("No pudimos comprobar si se completó el registro. Intenta de nuevo con el mismo correo.");
        return;
      }

      switch (data?.status) {
        case "confirmed":
          setConfirmedTicket({
            name: data.ticket_name,
            token: isTicketAccessToken(data.ticket_access_token) ? data.ticket_access_token : null,
          });
          break;
        case "duplicate_email":
          setMessage("Este correo ya está registrado para el evento.");
          break;
        case "ticket_unavailable":
          setTicketId("");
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

  if (read.status !== "ready") {
    return (
      <section aria-live="polite" className="ticket rounded-3xl bg-white p-7 sm:p-10">
        {read.status === "loading" && <p role="status">Cargando disponibilidad…</p>}
        {read.status === "unavailable" && (
          <>
            <h1 className="text-3xl font-bold">Evento no disponible</h1>
            <p className="mt-3 text-muted">El registro para este evento está cerrado.</p>
          </>
        )}
        {read.status === "error" && (
          <>
            <h1 className="text-2xl font-bold">No pudimos cargar la disponibilidad</h1>
            <button type="button" className={`mt-5 ${button}`} onClick={() => void loadEvent()}>
              Reintentar
            </button>
          </>
        )}
      </section>
    );
  }

  const event = read.event;
  const hasTickets = event.ticket_types.some(ticket => ticket.available);
  const totalRemaining = event.ticket_types.reduce<number | null>((total, ticket) => {
    return total === null || ticket.remaining === undefined ? null : total + ticket.remaining;
  }, 0);

  return (
    <article className="ticket grid overflow-hidden rounded-3xl bg-white lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="p-7 sm:p-12">
        <h1 className="break-words text-4xl font-bold leading-tight tracking-tight sm:text-6xl">{event.title}</h1>
        <dl className="mt-8 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted">Fecha y hora (UTC−06:00)</dt>
            <dd className="mt-1 font-semibold">
              <time dateTime={event.starts_at}>{eventDate.format(new Date(event.starts_at))}</time>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Lugar</dt>
            <dd className="mt-1 break-words font-semibold">{event.venue}</dd>
          </div>
        </dl>
        {event.description && (
          <p className="mt-8 max-w-prose whitespace-pre-wrap break-words leading-relaxed">{event.description}</p>
        )}
      </div>

      <div className="border-t-2 border-dashed border-perforation bg-stub p-7 sm:p-10 lg:border-l-2 lg:border-t-0">
        {confirmedTicket !== null ? (
          <div role="status">
            <h2 className="text-2xl font-bold">Registro confirmado</h2>
            <p className="mt-3 break-words">Tu entrada es <strong>{confirmedTicket.name}</strong>.</p>
            {confirmedTicket.token ? (
              <>
                <a href={ticketPath(confirmedTicket.token)} className={`mt-5 inline-block ${button}`}>
                  Ver mi entrada
                </a>
                <p className="mt-3 text-sm text-muted">Guarda el enlace de tu entrada para mostrarla el día del evento.</p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">Contacta al organizador para obtener tu entrada.</p>
            )}
          </div>
        ) : hasTickets ? (
          <form onSubmit={register} aria-busy={pending}>
            <h2 className="text-2xl font-bold">Regístrate</h2>
            {totalRemaining !== null && <p className="mt-2 text-sm font-semibold">{availabilityLabel(totalRemaining)}</p>}
            <fieldset disabled={pending} className="mt-5 grid min-w-0 gap-4">
              <label>
                Tipo de entrada
                <select required className={field} value={ticketId} onChange={e => setTicketId(e.target.value)}>
                  <option value="" disabled>Elige tu entrada</option>
                  {event.ticket_types.map(ticket => (
                    <option key={ticket.id} value={ticket.id} disabled={!ticket.available}>
                      {ticket.name}
                      {!ticket.available ? " · Agotada" : ticket.remaining !== undefined && ` · ${availabilityLabel(ticket.remaining)}`}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Nombre
                <input required autoComplete="name" maxLength={120} className={field} value={name} onChange={e => setName(e.target.value)} />
              </label>
              <label>
                Correo electrónico
                <input required type="email" autoComplete="email" maxLength={254} className={field} value={email} onChange={e => setEmail(e.target.value)} />
              </label>
              <button className={button} type="submit">{pending ? "Registrando…" : "Registrarme"}</button>
            </fieldset>
            {pending && <p role="status" className="sr-only">Registrando…</p>}
            {message && <p role="alert" className="mt-4 text-sm">{message}</p>}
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
