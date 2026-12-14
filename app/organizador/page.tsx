"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { AppFrame } from "../ui/app-frame";
import { Arrow, LoadingStatus, PortalArt, StatePanel } from "../ui/event-presentation";
import { Modal } from "../ui/modal";
import { isRegistrationDay, registrationPath } from "../event-registration";

type TicketType = { id: string; event_id: string; name: string; max_capacity: number };
type Event = { id: string; title: string; description: string; starts_at: string; venue: string; status: "borrador" | "publicado"; max_capacity: number | null; ticket_types: TicketType[] };
type RegistrationCounts = { total: number; by_ticket_type: Partial<Record<string, number>> };
type ListedEvent = Event & { registrationCounts: RegistrationCounts | null };
type EventForm = { title: string; description: string; starts_at: string; venue: string; status: "borrador" | "publicado"; max_capacity: string };
type Feedback = { text: string; tone: "error" | "success" | "info" };
type Confirmation = { ownerId: string; id: string; name: string; kind: "event" | "ticketType"; open: boolean };

const emptyEvent: EventForm = { title: "", description: "", starts_at: "", venue: "", status: "borrador", max_capacity: "" };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;

function localDate(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function remainingTickets(ticketType: TicketType, counts: RegistrationCounts | null) {
  const confirmed = counts?.by_ticket_type[ticketType.id];
  return confirmed === undefined ? null : Math.max(ticketType.max_capacity - confirmed, 0);
}

function totalRemainingTickets(event: ListedEvent) {
  if (!event.registrationCounts) return null;
  return event.ticket_types.reduce<number | null>((total, ticketType) => {
    const remaining = remainingTickets(ticketType, event.registrationCounts);
    return total === null || remaining === null ? null : total + remaining;
  }, 0);
}

export default function OrganizerPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Feedback | null>(null);
  const [eventEditorOwner, setEventEditorOwner] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [eventList, setEventList] = useState<{ ownerId: string; events: ListedEvent[] } | null>(null);
  const [eventsVersion, setEventsVersion] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(emptyEvent);
  const [ticketTypeEventId, setTicketTypeEventId] = useState<string | null>(null);
  const [ticketTypeId, setTicketTypeId] = useState<string | null>(null);
  const [ticketTypeName, setTicketTypeName] = useState("");
  const [ticketTypeCapacity, setTicketTypeCapacity] = useState("");
  const ticketTypeNameInput = useRef<HTMLInputElement>(null);
  const ticketTypeEditorTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    const client = supabase;
    client.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => { setSession(next); if (!next) setEventList(null); });
    return () => listener.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const eventEditorOpen = eventEditorOwner !== null && eventEditorOwner === userId;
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
        setMessage({ text: error.message, tone: "error" });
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
    setBusy(true); setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage({ text: error.message, tone: "error" });
    setBusy(false);
  }
  async function saveEvent(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session) return;
    setBusy(true); setMessage(null);
    const payload = { ...form, starts_at: new Date(form.starts_at).toISOString(), max_capacity: form.max_capacity ? Number(form.max_capacity) : null };
    const { error } = editing ? await supabase.from("events").update(payload).eq("id", editing) : await supabase.from("events").insert(payload);
    if (error) setMessage({ text: error.message, tone: "error" }); else { setEventEditorOwner(null); setMessage({ text: "Evento guardado.", tone: "success" }); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function deleteEvent(id: string) {
    if (!supabase || !session) return;
    setBusy(true); const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) {
      setMessage({ tone: "error", text: error.code === "23503" && error.message.includes("registrations")
        ? "Este evento tiene registros confirmados. Puedes volverlo a borrador para cerrar el registro."
        : error.message });
    } else { if (editing === id) { setEditing(null); setForm(emptyEvent); } setTicketTypeEventId(null); setMessage({ text: "Evento eliminado.", tone: "success" }); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function saveTicketType(e: FormEvent) {
    e.preventDefault(); if (!supabase || !session || !ticketTypeEventId) return;
    setBusy(true); setMessage(null);
    const payload = { name: ticketTypeName, max_capacity: Number(ticketTypeCapacity) };
    const { error } = ticketTypeId ? await supabase.from("ticket_types").update(payload).eq("id", ticketTypeId) : await supabase.from("ticket_types").insert({ ...payload, event_id: ticketTypeEventId });
    if (error) setMessage({ text: error.message, tone: "error" }); else { closeTicketTypeEditor(); setTicketTypeId(null); setMessage({ text: "Tipo de entrada guardado.", tone: "success" }); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function deleteTicketType(id: string) {
    if (!supabase || !session) return;
    setBusy(true); const { error } = await supabase.from("ticket_types").delete().eq("id", id);
    if (error) {
      setMessage({ tone: "error", text: error.code === "23503" && error.message.includes("registrations")
        ? "Este tipo de entrada tiene registros confirmados y no se puede eliminar."
        : error.message });
    } else { setTicketTypeEventId(null); setMessage({ text: "Tipo de entrada eliminado.", tone: "success" }); setEventsVersion(version => version + 1); }
    setBusy(false);
  }
  async function copyRegistrationLink(eventId: string) {
    try {
      await navigator.clipboard.writeText(new URL(registrationPath(eventId), window.location.origin).href);
      setMessage({ text: "Enlace de registro copiado.", tone: "success" });
    } catch {
      setMessage({ text: "Abre el enlace de registro y copia la dirección desde el navegador.", tone: "info" });
    }
  }
  function openEventEditor(event?: Event) {
    setMessage(null);
    setEditing(event?.id ?? null);
    setForm(event ? {
      title: event.title,
      description: event.description,
      starts_at: localDate(event.starts_at),
      venue: event.venue,
      status: event.status,
      max_capacity: event.max_capacity?.toString() ?? "",
    } : emptyEvent);
    setEventEditorOwner(userId ?? null);
  }

  function closeEventMenu(event: MouseEvent<HTMLButtonElement>) {
    const menu = event.currentTarget.closest("details");
    if (!menu) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }

  function editTicketType(trigger: HTMLButtonElement, eventId: string, ticketType?: TicketType) {
    ticketTypeEditorTrigger.current = trigger;
    setTicketTypeEventId(eventId); setTicketTypeId(ticketType?.id ?? null); setTicketTypeName(ticketType?.name ?? ""); setTicketTypeCapacity(ticketType?.max_capacity.toString() ?? "");
    window.requestAnimationFrame(() => ticketTypeNameInput.current?.focus());
  }

  function closeTicketTypeEditor() {
    setTicketTypeEventId(null);
    ticketTypeEditorTrigger.current?.focus();
  }

  function dismissConfirmation() {
    setConfirmation(previous => previous && { ...previous, open: false });
  }

  return (
    <AppFrame current="organizer" headerAction={session && (
      <button type="button" className="action-link" onClick={() => void supabase?.auth.signOut()}>Cerrar sesión</button>
    )}>
      {!supabase ? (
        <StatePanel heading="h1" title="Panel del organizador" description="Configura las variables públicas de Supabase para usar el panel." />
      ) : loading ? (
        <OrganizerSkeleton label="Cargando panel del organizador…" />
      ) : !session ? (
        <div className="registration-grid">
          <div className="event-stage view-enter">
            <PortalArt />
            <div className="stage-content flex min-h-[15rem] items-end sm:min-h-[20rem]">
              <h1 className="stage-title">Panel del organizador</h1>
            </div>
          </div>
          <form onSubmit={signIn} aria-busy={busy} className="form-panel grid gap-4">
            <h2 className="section-title mb-2">Inicia sesión</h2>
            <label className="field-label">
              Correo electrónico
              <input className="field" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            </label>
            <label className="field-label">
              Contraseña
              <input className="field" type="password" required value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
            {message && <OrganizerFeedback message={message} />}
            <button disabled={busy} className="button mt-2">{busy ? "Iniciando sesión…" : "Entrar"} <Arrow /></button>
          </form>
        </div>
      ) : (
        <>
          <div className="page-heading view-enter">
            <div className="min-w-0">
              <h1 className="page-title">Tus eventos</h1>
              <p className="mt-2 text-sm text-muted [overflow-wrap:anywhere]">Sesión de {session.user.email}</p>
            </div>
            <button type="button" className="button" onClick={() => openEventEditor()}>
              <span aria-hidden="true" className="text-lg leading-none">+</span> Nuevo evento
            </button>
          </div>
          {message && !eventEditorOpen && <div className="mb-5"><OrganizerFeedback message={message} /></div>}
          <section className="min-w-0" aria-labelledby="created-events">
            <div className="ledger-heading">
              <h2 id="created-events" className="font-semibold">Eventos creados</h2>
              {eventList?.ownerId === userId && <span className="text-sm text-muted tabular-nums">{events.length}</span>}
            </div>
            {events.length === 0 && (
              eventList?.ownerId === userId
                ? <StatePanel title="Aún no tienes eventos" description="Crea un evento para configurar sus tipos de entrada." />
                : !message && <div className="mt-4"><OrganizerSkeleton label="Cargando eventos…" /></div>
            )}
            <div className="workspace-ledger stagger mt-4 empty:hidden">
              {events.map(event => {
                const confirmed = event.registrationCounts?.total ?? null;
                const available = totalRemainingTickets(event);

                return (
                  <article key={event.id} className="min-w-0 p-5 sm:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <h3 className="section-title [overflow-wrap:anywhere]">{event.title}</h3>
                          <span className={`status-label ${event.status === "publicado" ? "status-positive" : ""}`}>
                            {event.status === "publicado" ? "Publicado" : "Borrador"}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-muted">
                          <time dateTime={event.starts_at}>{new Date(event.starts_at).toLocaleString("es-MX")}</time>
                        </p>
                        <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">{event.venue}</p>
                        {event.description && <p className="mt-3 max-w-prose whitespace-pre-wrap [overflow-wrap:anywhere]">{event.description}</p>}
                      </div>
                      <details className="event-tools" name="event-actions" onKeyDown={keyboardEvent => {
                        if (keyboardEvent.key !== "Escape" || !keyboardEvent.currentTarget.open) return;
                        keyboardEvent.currentTarget.open = false;
                        keyboardEvent.currentTarget.querySelector("summary")?.focus();
                      }}>
                        <summary className="button button-secondary">
                          Acciones <span className="action-chevron" aria-hidden="true" />
                        </summary>
                        <div className="event-tools-panel">
                          <button type="button" className="action-link justify-start" aria-label={`Editar evento ${event.title}`}
                            onClick={clickEvent => { closeEventMenu(clickEvent); openEventEditor(event); }}>Editar</button>
                          <button type="button" disabled={busy} className="action-link danger-action justify-start" aria-label={`Eliminar evento ${event.title}`}
                            onClick={clickEvent => {
                              closeEventMenu(clickEvent);
                              setConfirmation({ ownerId: session.user.id, id: event.id, name: event.title, kind: "event", open: true });
                            }}>Eliminar</button>
                        </div>
                      </details>
                    </div>

                    <dl className="mt-6 grid gap-x-6 gap-y-4 border-y border-line py-4 tabular-nums min-[23rem]:grid-cols-2 sm:grid-cols-3">
                      <div>
                        <dt className="text-sm text-muted">Registros confirmados</dt>
                        <dd className="mt-1 font-semibold"><span key={confirmed} className="feedback-enter inline-block text-xl">{confirmed?.toLocaleString("es-MX") ?? "No disponible"}</span></dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted">Entradas disponibles</dt>
                        <dd className="mt-1 font-semibold"><span key={available} className="feedback-enter inline-block text-xl">{available?.toLocaleString("es-MX") ?? "No disponible"}</span></dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted">Aforo asignado</dt>
                        <dd className="mt-1 text-xl font-semibold">{event.ticket_types.reduce((sum, ticketType) => sum + ticketType.max_capacity, 0)}
                          <span className="text-sm font-normal text-muted">{event.max_capacity === null ? " sin límite total" : ` / ${event.max_capacity}`}</span>
                        </dd>
                      </div>
                    </dl>
                    {event.status === "publicado" && isRegistrationDay(event.starts_at) && (
                      <div className="mt-2 flex flex-wrap gap-2 text-sm">
                        <a href={registrationPath(event.id)} className="action-link">Abrir registro público</a>
                        <button type="button" onClick={() => void copyRegistrationLink(event.id)} className="action-link">Copiar enlace</button>
                      </div>
                    )}

                    <div className="mt-5 border-t border-line pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-x-3">
                        <h4 className="font-bold">Tipos de entrada</h4>
                        <button type="button" onClick={clickEvent => editTicketType(clickEvent.currentTarget, event.id)} className="action-link text-sm">Agregar tipo</button>
                      </div>
                      {event.ticket_types.length === 0 ? (
                        <p className="mt-3 text-sm text-muted">Sin tipos de entrada.</p>
                      ) : (
                        <ul className="mt-3 divide-y divide-line border-y border-line">
                          {event.ticket_types.map(ticketType => {
                            const remaining = remainingTickets(ticketType, event.registrationCounts);
                            const capacity = ticketType.max_capacity.toLocaleString("es-MX");

                            return (
                              <li key={ticketType.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                                <div className="min-w-0">
                                  <p className="font-semibold [overflow-wrap:anywhere]">{ticketType.name}</p>
                                  <p className="text-sm text-muted tabular-nums">
                                    {remaining === null
                                      ? `Disponibilidad no disponible (${capacity} de aforo)`
                                      : `${remaining.toLocaleString("es-MX")} de ${capacity} disponibles`}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-2 text-sm">
                                  <button type="button" onClick={clickEvent => editTicketType(clickEvent.currentTarget, event.id, ticketType)} className="action-link" aria-label={`Editar tipo ${ticketType.name}`}>Editar</button>
                                  <button type="button" disabled={busy} onClick={() => setConfirmation({ ownerId: session.user.id, id: ticketType.id, name: ticketType.name, kind: "ticketType", open: true })} className="action-link danger-action" aria-label={`Eliminar tipo ${ticketType.name}`}>Eliminar</button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {ticketTypeEventId === event.id && (
                        <form onSubmit={saveTicketType} className="reveal-panel mt-4 grid gap-4 rounded-control bg-canvas p-4 sm:grid-cols-2">
                          <h5 className="col-span-full font-bold">{ticketTypeId ? "Editar tipo de entrada" : "Nuevo tipo de entrada"}</h5>
                          <label className="field-label">
                            Nombre
                            <input ref={ticketTypeNameInput} className="field" required value={ticketTypeName} onChange={e => setTicketTypeName(e.target.value)} />
                          </label>
                          <label className="field-label">
                            Aforo
                            <input className="field" type="number" min="1" step="1" required value={ticketTypeCapacity} onChange={e => setTicketTypeCapacity(e.target.value)} />
                          </label>
                          <div className="col-span-full flex flex-wrap gap-2">
                            <button disabled={busy} className="button">Guardar tipo</button>
                            <button type="button" onClick={closeTicketTypeEditor} className="action-link">Cancelar</button>
                          </div>
                        </form>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <Modal open={eventEditorOpen} titleId="event-editor-title" busy={busy} onDismiss={() => setEventEditorOwner(null)}>
            <form onSubmit={saveEvent} aria-busy={busy} className="grid gap-4 sm:grid-cols-2">
              <h2 id="event-editor-title" className="section-title col-span-full mb-2">{editing ? "Editar evento" : "Nuevo evento"}</h2>
              <label className="field-label">
                Nombre
                <input data-initial-focus className="field" required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="field-label">
                Lugar
                <input className="field" required value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
              </label>
              <label className="field-label">
                Fecha y hora
                <input className="field" type="datetime-local" required value={form.starts_at} onChange={e => setForm({ ...form, starts_at: e.target.value })} />
              </label>
              <label className="field-label">
                Aforo total (opcional)
                <input className="field" type="number" min="1" step="1" value={form.max_capacity} onChange={e => setForm({ ...form, max_capacity: e.target.value })} />
              </label>
              <label className="field-label col-span-full">
                Descripción
                <textarea className="field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </label>
              <label className="field-label col-span-full">
                Estado
                <select className="field" aria-describedby="publication-hint" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as EventForm["status"] })}>
                  <option value="borrador">Borrador</option>
                  <option value="publicado">Publicado</option>
                </select>
              </label>
              <p id="publication-hint" className="col-span-full text-sm text-muted">
                Para publicar, agrega al menos un tipo de entrada. La suma de sus aforos debe respetar el límite del evento.
              </p>
              {message?.tone === "error" && <div className="col-span-full"><OrganizerFeedback message={message} /></div>}
              <div className="col-span-full flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                <button type="button" className="button button-secondary" disabled={busy} onClick={() => setEventEditorOwner(null)}>Cancelar</button>
                <button disabled={busy} className="button">{busy ? "Guardando…" : "Guardar evento"}</button>
              </div>
            </form>
          </Modal>

          <Modal open={Boolean(confirmation?.open && confirmation.ownerId === userId)} titleId="delete-title" descriptionId="delete-description" onDismiss={dismissConfirmation}>
            <h2 id="delete-title" className="section-title">{confirmation?.kind === "event" ? "Eliminar evento" : "Eliminar tipo de entrada"}</h2>
            {confirmation && (
              <p id="delete-description" className="mt-3 text-muted [overflow-wrap:anywhere]">
                {confirmation.kind === "event"
                  ? <>¿Eliminar <strong>{confirmation.name}</strong> y todos sus tipos de entrada?</>
                  : <>¿Eliminar el tipo de entrada <strong>{confirmation.name}</strong>?</>}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" className="button button-secondary" data-initial-focus onClick={dismissConfirmation}>Cancelar</button>
              <button type="button" className="button button-danger" disabled={busy} onClick={() => {
                if (!confirmation) return;
                dismissConfirmation();
                if (confirmation.kind === "event") void deleteEvent(confirmation.id);
                else void deleteTicketType(confirmation.id);
              }}>Eliminar</button>
            </div>
          </Modal>
        </>
      )}
    </AppFrame>
  );
}

function OrganizerFeedback({ message }: { message: Feedback }) {
  const tone = { error: "feedback-error", success: "feedback-success", info: "" }[message.tone];
  return <p role={message.tone === "error" ? "alert" : "status"} className={`feedback feedback-enter text-sm ${tone}`}>{message.text}</p>;
}

function OrganizerSkeleton({ label }: { label: string }) {
  return (
    <LoadingStatus label={label}>
      <div className="sheet grid min-h-52 content-start gap-4 p-6">
        <span className="skeleton-block h-8 w-2/5" />
        <span className="skeleton-block h-6 w-3/5" />
        <span className="skeleton-block mt-3 h-14 w-full" />
      </div>
    </LoadingStatus>
  );
}
