"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { isRegistrationDay, registrationPath } from "../event-registration";

type Ticket = { id: string; event_id: string; name: string; max_capacity: number };
type Event = { id: string; title: string; description: string; starts_at: string; venue: string; status: "borrador" | "publicado"; max_capacity: number | null; ticket_types: Ticket[] };
type RegistrationCounts = { total: number; by_ticket_type: Partial<Record<string, number>> };
type ListedEvent = Event & { registrationCounts: RegistrationCounts | null };
type EventForm = { title: string; description: string; starts_at: string; venue: string; status: "borrador" | "publicado"; max_capacity: string };
const emptyEvent: EventForm = { title: "", description: "", starts_at: "", venue: "", status: "borrador", max_capacity: "" };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;
const input = "mt-1 w-full rounded-xl border border-perforation bg-white px-4 py-3 text-ink";
const button = "rounded-full bg-ink px-5 py-3 font-semibold text-white hover:bg-button-hover disabled:opacity-50";

function localDate(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function remainingTickets(ticket: Ticket, counts: RegistrationCounts | null) {
  const confirmed = counts?.by_ticket_type[ticket.id];
  return confirmed === undefined ? null : Math.max(ticket.max_capacity - confirmed, 0);
}

function totalRemainingTickets(event: ListedEvent) {
  if (!event.registrationCounts) return null;
  return event.ticket_types.reduce<number | null>((total, ticket) => {
    const remaining = remainingTickets(ticket, event.registrationCounts);
    return total === null || remaining === null ? null : total + remaining;
  }, 0);
}

export default function Organizador() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [eventList, setEventList] = useState<{ ownerId: string; events: ListedEvent[] } | null>(null);
  const [eventsVersion, setEventsVersion] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyEvent);
  const [ticketEvent, setTicketEvent] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [ticketName, setTicketName] = useState("");
  const [ticketCapacity, setTicketCapacity] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    const client = supabase;
    client.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => { setSession(next); if (!next) setEventList(null); });
    return () => listener.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const events = eventList && eventList.ownerId === userId ? eventList.events : [];
  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    const ownerId = userId;
    let request: AbortController | undefined;

    async function loadEvents() {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      const { data, error } = await client.from("events")
        .select("id,title,description,starts_at,venue,status,max_capacity,ticket_types(id,event_id,name,max_capacity)")
        .eq("owner_id", ownerId).order("starts_at").abortSignal(signal);
      if (signal.aborted) return;
      if (error) {
        setMessage(error.message);
        setEventList(previous => previous?.ownerId === ownerId ? {
          ownerId,
          events: previous.events.map(event => ({ ...event, registrationCounts: null })),
        } : previous);
        return;
      }

      const ownedEvents = (data ?? []) as Event[];
      let counts: Partial<Record<string, RegistrationCounts>> = {};
      if (ownedEvents.length > 0) {
        const result = await client.rpc("get_organizer_registration_counts", {
          p_event_ids: ownedEvents.map(event => event.id),
        }).abortSignal(signal);
        if (signal.aborted) return;
        if (!result.error && result.data) counts = result.data;
      }
      setEventList({
        ownerId,
        events: ownedEvents.map(event => ({ ...event, registrationCounts: counts[event.id] ?? null })),
      });
    }

    const refreshEvents = () => { if (!document.hidden) void loadEvents(); };
    void loadEvents();
    window.addEventListener("focus", refreshEvents);
    document.addEventListener("visibilitychange", refreshEvents);
    return () => {
      request?.abort();
      window.removeEventListener("focus", refreshEvents);
      document.removeEventListener("visibilitychange", refreshEvents);
    };
  }, [userId, eventsVersion]);

  async function signIn(e: FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    setBusy(false);
  }
  async function saveEvent(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session) return;
    setBusy(true); setMessage("");
    const payload = { ...form, starts_at: new Date(form.starts_at).toISOString(), max_capacity: form.max_capacity ? Number(form.max_capacity) : null };
    const { error } = editing ? await supabase.from("events").update(payload).eq("id", editing) : await supabase.from("events").insert(payload);
    if (error) setMessage(error.message); else { setForm(emptyEvent); setEditing(null); setMessage("Evento guardado."); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function deleteEvent(id: string) {
    if (!supabase || !session || !confirm("¿Eliminar este evento y todos sus tipos de entrada?")) return;
    setBusy(true); const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) {
      setMessage(error.code === "23503" && error.message.includes("registrations")
        ? "Este evento tiene registros confirmados. Puedes volverlo a borrador para cerrar el registro."
        : error.message);
    } else { if (editing === id) { setEditing(null); setForm(emptyEvent); } setTicketEvent(null); setMessage("Evento eliminado."); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function saveTicket(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session || !ticketEvent) return;
    setBusy(true); setMessage("");
    const payload = { name: ticketName, max_capacity: Number(ticketCapacity) };
    const { error } = ticketId ? await supabase.from("ticket_types").update(payload).eq("id", ticketId) : await supabase.from("ticket_types").insert({ ...payload, event_id: ticketEvent });
    if (error) setMessage(error.message); else { setTicketEvent(null); setTicketId(null); setMessage("Tipo de entrada guardado."); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function deleteTicket(id: string) {
    if (!supabase || !session || !confirm("¿Eliminar este tipo de entrada?")) return;
    setBusy(true); const { error } = await supabase.from("ticket_types").delete().eq("id", id);
    if (error) {
      setMessage(error.code === "23503" && error.message.includes("registrations")
        ? "Este tipo de entrada tiene registros confirmados y no se puede eliminar."
        : error.message);
    } else { setTicketEvent(null); setMessage("Tipo de entrada eliminado."); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function copyRegistrationLink(eventId: string) {
    try {
      await navigator.clipboard.writeText(new URL(registrationPath(eventId), window.location.origin).href);
      setMessage("Enlace de registro copiado.");
    } catch {
      setMessage("Abre el enlace de registro y copia la dirección desde el navegador.");
    }
  }
  function editEvent(event: Event) {
    setEditing(event.id); setForm({ title: event.title, description: event.description, starts_at: localDate(event.starts_at), venue: event.venue, status: event.status, max_capacity: event.max_capacity?.toString() ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function editTicket(eventId: string, ticket?: Ticket) {
    setTicketEvent(eventId); setTicketId(ticket?.id ?? null); setTicketName(ticket?.name ?? ""); setTicketCapacity(ticket?.max_capacity.toString() ?? "");
  }

  return <div className="mx-auto min-h-svh max-w-6xl px-6 py-8 sm:px-10">
    <header className="flex items-center justify-between gap-4"><Link href="/" className="text-xl font-bold">door list.</Link>{session && <button className="text-sm underline" onClick={() => void supabase?.auth.signOut()}>Cerrar sesión</button>}</header>
    <main className="py-12"><p className="text-sm font-semibold uppercase tracking-widest text-muted">Espacio del organizador</p><h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Tus eventos</h1>
      {!supabase ? <p className="mt-8">Configura las variables públicas de Supabase para usar el panel.</p> : loading ? <p className="mt-8">Cargando…</p> : !session ? <form onSubmit={signIn} className="ticket mt-8 grid max-w-md gap-4 rounded-3xl bg-white p-7"><h2 className="text-xl font-bold">Inicia sesión</h2><label>Correo<input className={input} type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label><label>Contraseña<input className={input} type="password" required value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></label><button disabled={busy} className={button}>Entrar</button></form> : <>
      <p className="mt-3 text-muted">Crea eventos y administra sus tipos de entrada. Sesión: {session.user.email}</p>
      {message && <p role="status" className="mt-5 rounded-xl bg-white p-4">{message}</p>}
      <form onSubmit={saveEvent} className="ticket mt-8 grid gap-4 rounded-3xl bg-white p-7 sm:grid-cols-2"><h2 className="text-2xl font-bold sm:col-span-2">{editing ? "Editar evento" : "Nuevo evento"}</h2>
        <label>Nombre<input className={input} required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label><label>Lugar<input className={input} required value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} /></label>
        <label>Fecha y hora<input className={input} type="datetime-local" required value={form.starts_at} onChange={e => setForm({ ...form, starts_at: e.target.value })} /></label><label>Aforo total (opcional)<input className={input} type="number" min="1" step="1" value={form.max_capacity} onChange={e => setForm({ ...form, max_capacity: e.target.value })} /></label>
        <label className="sm:col-span-2">Descripción<textarea className={input} rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <label>Estado<select className={input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value as EventForm["status"] })}><option value="borrador">Borrador</option><option value="publicado">Publicado</option></select></label>
        <p className="self-end text-sm text-muted">Para publicar, el evento debe tener al menos un tipo de entrada. La suma de sus aforos no puede superar el límite del evento.</p>
        <div className="flex gap-4 sm:col-span-2"><button disabled={busy} className={button}>Guardar evento</button>{editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyEvent); }} className="underline">Cancelar edición</button>}</div>
      </form>
      <section className="mt-12" aria-label="Lista de eventos"><h2 className="text-2xl font-bold">Eventos creados</h2>{events.length === 0 && <p className="mt-4 text-muted">Aún no tienes eventos.</p>}
      <div className="mt-5 grid gap-5">{events.map(event => {
        const confirmed = event.registrationCounts?.total ?? null;
        const available = totalRemainingTickets(event);
        return <article key={event.id} className="ticket rounded-3xl bg-white p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm uppercase tracking-wide text-muted">{event.status}</p><h3 className="mt-1 text-2xl font-bold">{event.title}</h3><p className="mt-2 text-muted">{new Date(event.starts_at).toLocaleString("es-MX")} · {event.venue}</p><p className="mt-2 whitespace-pre-wrap">{event.description}</p></div><div className="flex gap-4 text-sm"><button onClick={() => editEvent(event)} className="underline">Editar</button><button disabled={busy} onClick={() => void deleteEvent(event.id)} className="underline">Eliminar</button></div></div>
        <p className="mt-4 text-sm font-semibold">
          {confirmed === null
            ? "Conteo de registros no disponible"
            : `${confirmed.toLocaleString("es-MX")} ${confirmed === 1 ? "registro confirmado" : "registros confirmados"}`}
        </p>
        <p className="mt-1 text-sm font-semibold">
          {available === null
            ? "Disponibilidad no disponible"
            : `${available.toLocaleString("es-MX")} ${available === 1 ? "entrada disponible" : "entradas disponibles"} en total`}
        </p>
        {event.status === "publicado" && isRegistrationDay(event.starts_at) && (
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <a href={registrationPath(event.id)} className="underline">Abrir registro público</a>
            <button type="button" onClick={() => void copyRegistrationLink(event.id)} className="underline">
              Copiar enlace
            </button>
          </div>
        )}
        <div className="mt-6 border-t border-perforation pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h4 className="font-bold">Tipos de entrada</h4><button onClick={() => editTicket(event.id)} className="text-sm font-semibold underline">+ Agregar tipo</button></div><p className="mt-2 text-sm text-muted">Aforo asignado: {event.ticket_types.reduce((sum, ticket) => sum + ticket.max_capacity, 0)}{event.max_capacity === null ? " · Sin límite total" : ` / ${event.max_capacity}`}</p>
        {event.ticket_types.length === 0 ? <p className="mt-3 text-sm text-muted">Sin tipos de entrada.</p> : (
          <ul className="mt-3 divide-y divide-perforation">
            {event.ticket_types.map(ticket => {
              const remaining = remainingTickets(ticket, event.registrationCounts);
              const capacity = ticket.max_capacity.toLocaleString("es-MX");
              return (
                <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span>
                    {ticket.name} · {remaining === null
                      ? `Disponibilidad no disponible (${capacity} de aforo)`
                      : `${remaining.toLocaleString("es-MX")} de ${capacity} disponibles`}
                  </span>
                  <span className="flex gap-4 text-sm">
                    <button onClick={() => editTicket(event.id, ticket)} className="underline">Editar</button>
                    <button disabled={busy} onClick={() => void deleteTicket(ticket.id)} className="underline">Eliminar</button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {ticketEvent === event.id && <form onSubmit={saveTicket} className="mt-5 grid gap-4 rounded-2xl bg-stub p-5 sm:grid-cols-2"><h5 className="font-bold sm:col-span-2">{ticketId ? "Editar tipo de entrada" : "Nuevo tipo de entrada"}</h5><label>Nombre<input className={input} required value={ticketName} onChange={e => setTicketName(e.target.value)} /></label><label>Aforo<input className={input} type="number" min="1" step="1" required value={ticketCapacity} onChange={e => setTicketCapacity(e.target.value)} /></label><div className="flex gap-4 sm:col-span-2"><button disabled={busy} className={button}>Guardar tipo</button><button type="button" onClick={() => setTicketEvent(null)} className="underline">Cancelar</button></div></form>}</div>
      </article>;
      })}</div></section></>}
      {!session && message && <p role="alert" className="mt-4">{message}</p>}
    </main></div>;
}
