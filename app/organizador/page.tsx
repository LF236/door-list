"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { AppFrame } from "../ui/app-frame";
import { Arrow, LoadingStatus, PortalArt, StatePanel } from "../ui/event-presentation";
import { Modal } from "../ui/modal";
import { registrationPath } from "../../lib/event-registration";
import { eventTimeZoneLabel, formatEventDate, formatLocalDateInput, formatNumber, isRegistrationDay } from "../../lib/format";
import type { OrganizerEvent, OrganizerTicketType, RegistrationCounts } from "../../lib/events";
import {
  createOrganizerClient, persistEvent, persistTicketType, readOrganizerEvents, readRegistrationCounts,
  removeEvent, removeTicketType,
} from "../../lib/supabase/browser";

type ListedEvent = OrganizerEvent & { registrationCounts: RegistrationCounts | null };
type EventForm = Omit<OrganizerEvent, "id" | "ticketTypes" | "maxCapacity"> & { maxCapacity: string };
type Feedback = { text: string; tone: "error" | "success" | "info" };
type Confirmation = { ownerId: string; id: string; name: string; kind: "event" | "ticketType"; open: boolean };

const emptyEvent: EventForm = { title: "", description: "", startsAt: "", venue: "", status: "borrador", maxCapacity: "" };
const supabase = createOrganizerClient();

function remainingTickets(ticketType: OrganizerTicketType, counts: RegistrationCounts | null) {
  const confirmed = counts?.byTicketType[ticketType.id];
  return confirmed === undefined ? null : Math.max(ticketType.maxCapacity - confirmed, 0);
}

function totalRemainingTickets(event: ListedEvent) {
  if (!event.registrationCounts) return null;
  return event.ticketTypes.reduce<number | null>((total, ticketType) => {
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
    let active = true;
    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) throw error;
      setSession(data.session);
    }).catch(() => {
      if (active) setMessage({ text: "No pudimos comprobar tu sesión. Vuelve a iniciar sesión.", tone: "error" });
    }).finally(() => {
      if (active) setLoading(false);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) setEventList(null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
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
      try {
        const { events: ownedEvents, error } = await readOrganizerEvents(client, ownerId, signal);
        if (signal.aborted) return;
        if (error) throw error;

        const counts = ownedEvents.length > 0
          ? await readRegistrationCounts(client, ownedEvents.map(event => event.id), signal)
          : {};
        if (signal.aborted) return;
        setEventList({
          ownerId,
          events: ownedEvents.map(event => ({ ...event, registrationCounts: counts[event.id] ?? null })),
        });
      } catch {
        if (signal.aborted) return;
        setMessage({ text: "No pudimos cargar tus eventos. Vuelve a abrir el panel para reintentar.", tone: "error" });
        setEventList(previous => previous?.ownerId === ownerId ? {
          ownerId,
          events: previous.events.map(event => ({ ...event, registrationCounts: null })),
        } : previous);
      }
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

  async function runMutation(fallback: string, mutate: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await mutate();
    } catch {
      setMessage({ text: fallback, tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  function showMutationSuccess(text: string) {
    setMessage({ text, tone: "success" });
    setEventsVersion(version => version + 1);
  }

  async function signIn(event: FormEvent) {
    event.preventDefault();
    const client = supabase;
    if (!client) return;

    await runMutation("No pudimos iniciar sesión. Intenta de nuevo.", async () => {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error?.code === "invalid_credentials") {
        setMessage({ text: "Revisa el correo y la contraseña e intenta de nuevo.", tone: "error" });
      } else if (error) {
        throw error;
      }
    });
  }

  async function signOut() {
    const client = supabase;
    if (!client) return;
    await runMutation("No pudimos cerrar la sesión. Intenta de nuevo.", async () => {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    });
  }

  async function saveEvent(event: FormEvent) {
    event.preventDefault();
    const client = supabase;
    if (!client || !session) return;

    await runMutation("No pudimos guardar el evento. Revisa los datos e intenta de nuevo.", async () => {
      const startsAt = new Date(form.startsAt);
      if (!Number.isFinite(startsAt.getTime())) {
        setMessage({ text: "Ingresa una fecha y hora válidas.", tone: "error" });
        return;
      }

      const { error } = await persistEvent(client, {
        ...form,
        startsAt: startsAt.toISOString(),
        maxCapacity: form.maxCapacity ? Number(form.maxCapacity) : null,
      }, editing);
      if (error?.code === "23514" && error.message.includes("published_event_has_ticket_type")) {
        setMessage({ text: "Agrega al menos un tipo de entrada antes de publicar el evento.", tone: "error" });
        return;
      }
      if (error?.code === "23514" && error.message.includes("menor que la suma de los aforos asignados")) {
        setMessage({ text: "El aforo total debe cubrir las plazas asignadas a los tipos de entrada.", tone: "error" });
        return;
      }
      if (error) throw error;

      setEventEditorOwner(null);
      showMutationSuccess("Evento guardado.");
    });
  }

  async function deleteEvent(id: string) {
    const client = supabase;
    if (!client || !session) return;

    await runMutation("No pudimos eliminar el evento. Intenta de nuevo.", async () => {
      const { error } = await removeEvent(client, id);
      if (error?.code === "23503" && error.message.includes("registrations")) {
        setMessage({ text: "Este evento tiene registros confirmados. Puedes volverlo a borrador para cerrar el registro.", tone: "error" });
        return;
      }
      if (error) throw error;

      if (editing === id) {
        setEditing(null);
        setForm(emptyEvent);
      }
      setTicketTypeEventId(null);
      showMutationSuccess("Evento eliminado.");
    });
  }

  async function saveTicketType(event: FormEvent) {
    event.preventDefault();
    const client = supabase;
    if (!client || !session || !ticketTypeEventId) return;

    await runMutation("No pudimos guardar el tipo de entrada. Revisa los datos e intenta de nuevo.", async () => {
      const { error } = await persistTicketType(client, ticketTypeEventId, ticketTypeName, Number(ticketTypeCapacity), ticketTypeId);
      if (error?.code === "23505") {
        setMessage({ text: "Ya hay un tipo de entrada con ese nombre para el evento.", tone: "error" });
        return;
      }
      if (error?.code === "23514" && error.message.includes("menor que el número de registros confirmados")) {
        setMessage({ text: "El aforo debe cubrir los registros ya confirmados para este tipo de entrada.", tone: "error" });
        return;
      }
      if (error?.code === "23514" && error.message.includes("supera el límite del evento")) {
        setMessage({ text: "Reduce el aforo de este tipo de entrada o aumenta el límite del evento.", tone: "error" });
        return;
      }
      if (error) throw error;

      closeTicketTypeEditor();
      setTicketTypeId(null);
      showMutationSuccess("Tipo de entrada guardado.");
    });
  }

  async function deleteTicketType(id: string) {
    const client = supabase;
    if (!client || !session) return;

    await runMutation("No pudimos eliminar el tipo de entrada. Intenta de nuevo.", async () => {
      const { error } = await removeTicketType(client, id);
      if (error?.code === "23503" && error.message.includes("registrations")) {
        setMessage({ text: "Este tipo de entrada tiene registros confirmados y no se puede eliminar.", tone: "error" });
        return;
      }
      if (error?.code === "23514" && error.message.includes("published_event_has_ticket_type")) {
        setMessage({ text: "Vuelve el evento a borrador para eliminar su último tipo de entrada.", tone: "error" });
        return;
      }
      if (error) throw error;

      setTicketTypeEventId(null);
      showMutationSuccess("Tipo de entrada eliminado.");
    });
  }

  async function copyRegistrationLink(eventId: string) {
    try {
      await navigator.clipboard.writeText(new URL(registrationPath(eventId), window.location.origin).href);
      setMessage({ text: "Enlace de registro copiado.", tone: "success" });
    } catch {
      setMessage({ text: "Abre el enlace de registro y copia la dirección desde el navegador.", tone: "info" });
    }
  }
  function openEventEditor(event?: OrganizerEvent) {
    setMessage(null);
    setEditing(event?.id ?? null);
    setForm(event ? {
      title: event.title,
      description: event.description,
      startsAt: formatLocalDateInput(event.startsAt),
      venue: event.venue,
      status: event.status,
      maxCapacity: event.maxCapacity?.toString() ?? "",
    } : emptyEvent);
    setEventEditorOwner(userId ?? null);
  }

  function closeEventMenu(event: MouseEvent<HTMLButtonElement>) {
    const menu = event.currentTarget.closest("details");
    if (!menu) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }

  function editTicketType(trigger: HTMLButtonElement, eventId: string, ticketType?: OrganizerTicketType) {
    ticketTypeEditorTrigger.current = trigger;
    setTicketTypeEventId(eventId); setTicketTypeId(ticketType?.id ?? null); setTicketTypeName(ticketType?.name ?? ""); setTicketTypeCapacity(ticketType?.maxCapacity.toString() ?? "");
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
      <button type="button" className="action-link" disabled={busy} onClick={() => void signOut()}>Cerrar sesión</button>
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
                          <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time> ({eventTimeZoneLabel})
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
                        <dd className="mt-1 font-semibold"><span key={confirmed} className="feedback-enter inline-block text-xl">{confirmed === null ? "No disponible" : formatNumber(confirmed)}</span></dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted">Entradas disponibles</dt>
                        <dd className="mt-1 font-semibold"><span key={available} className="feedback-enter inline-block text-xl">{available === null ? "No disponible" : formatNumber(available)}</span></dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted">Aforo asignado</dt>
                        <dd className="mt-1 text-xl font-semibold">{event.ticketTypes.reduce((sum, ticketType) => sum + ticketType.maxCapacity, 0)}
                          <span className="text-sm font-normal text-muted">{event.maxCapacity === null ? " sin límite total" : ` / ${event.maxCapacity}`}</span>
                        </dd>
                      </div>
                    </dl>
                    {event.status === "publicado" && isRegistrationDay(event.startsAt) && (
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
                      {event.ticketTypes.length === 0 ? (
                        <p className="mt-3 text-sm text-muted">Sin tipos de entrada.</p>
                      ) : (
                        <ul className="mt-3 divide-y divide-line border-y border-line">
                          {event.ticketTypes.map(ticketType => {
                            const remaining = remainingTickets(ticketType, event.registrationCounts);
                            const capacity = formatNumber(ticketType.maxCapacity);

                            return (
                              <li key={ticketType.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
                                <div className="min-w-0">
                                  <p className="font-semibold [overflow-wrap:anywhere]">{ticketType.name}</p>
                                  <p className="text-sm text-muted tabular-nums">
                                    {remaining === null
                                      ? `Disponibilidad no disponible (${capacity} de aforo)`
                                      : `${formatNumber(remaining)} de ${capacity} disponibles`}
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
                <input className="field" type="datetime-local" required value={form.startsAt} onChange={e => setForm({ ...form, startsAt: e.target.value })} />
              </label>
              <label className="field-label">
                Aforo total (opcional)
                <input className="field" type="number" min="1" step="1" value={form.maxCapacity} onChange={e => setForm({ ...form, maxCapacity: e.target.value })} />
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
