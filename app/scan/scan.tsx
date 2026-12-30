"use client";

import { useCallback, useEffect, useState } from "react";
import { formatEventDate } from "../../lib/format";
import {
  checkInRegistration, checkInTicket, findScanTicket, readScanEvents,
  type ScanEvent, type ScanMatch, type ScanResult,
} from "../../lib/supabase/check-in";
import { useOrganizerSession, OrganizerSkeleton } from "../dashboard/organizer-session";
import { Arrow, LoadingStatus, StatePanel } from "../ui/event-presentation";
import { Camera } from "./camera";

export function Scan({ eventId }: { eventId?: string }) {
  const { client } = useOrganizerSession();
  const [events, setEvents] = useState<ScanEvent[] | null | undefined>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;
    void readScanEvents(client, signal).then(list => {
      if (!signal.aborted) setEvents(list);
    }).catch(() => {
      if (!signal.aborted) setEvents(null);
    });
    return () => request.abort();
  }, [client, attempt]);

  if (events === undefined) return <OrganizerSkeleton label="Cargando eventos…" />;
  if (!events) return (
    <StatePanel heading="h1" title="No pudimos cargar los eventos" alert>
      <button className="button" onClick={() => {
        setEvents(undefined);
        setAttempt(value => value + 1);
      }}>Reintentar</button>
    </StatePanel>
  );
  if (!events.length) return (
    <StatePanel heading="h1" title="Sin eventos disponibles" description="Necesitas acceso a un evento publicado para escanear entradas." />
  );

  const selected = events.find(event => event.id === eventId) ?? (!eventId && events.length === 1 ? events[0] : null);
  return (
    <div className="mx-auto grid w-full max-w-[clamp(17rem,calc(100svh-22rem),32rem)] gap-4">
      <header className="page-heading mb-0!">
        <h1 className="page-title">Control de acceso</h1>
      </header>
      {selected ? (
        <Scanner key={selected.id} event={selected} canSwitch={events.length > 1} />
      ) : (
        <section className="sheet" aria-labelledby="event-selection">
          <div className="panel-heading"><h2 className="section-title" id="event-selection">Elige el evento</h2></div>
          {eventId && <p role="alert" className="px-5 pt-4 text-danger">Evento no disponible para esta cuenta.</p>}
          <ul className="divide-y divide-line">
            {events.map(event => (
              <li key={event.id}>
                <a className="flex items-center justify-between gap-4 p-5 hover:bg-stub" href={`/scan?eventId=${event.id}`}>
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p className="text-lg font-semibold">{event.title}</p>
                    <p className="text-sm text-muted">{formatEventDate(event.startsAt)}</p>
                  </div>
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

type Mode = "camera" | "manual" | "email" | "pending" | "error" | ScanResult;

function Scanner({ event, canSwitch }: { event: ScanEvent; canSwitch: boolean }) {
  const { client } = useOrganizerSession();
  const [mode, setMode] = useState<Mode>("camera");

  const submit = useCallback(async (input: string | ScanMatch) => {
    setMode("pending");
    try {
      setMode(typeof input === "string"
        ? await checkInTicket(client, event.id, input)
        : await checkInRegistration(client, event.id, input.registrationId));
    } catch {
      setMode("error");
    }
  }, [client, event.id]);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h2 className="section-title">{event.title}</h2>
          <p className="text-sm text-muted">{formatEventDate(event.startsAt)}</p>
        </div>
        {canSwitch && <a className="action-link shrink-0" href="/scan">Cambiar</a>}
      </div>
      <div className="grid min-w-0 gap-4 text-center" aria-live="polite" aria-atomic="true">
        {mode === "camera" ? (
          <>
            <Camera onRead={submit} />
            <p className="font-semibold">Centra el QR para registrar el acceso</p>
            <div className="grid grid-cols-2 gap-2">
              <button className="button button-secondary min-h-14! text-base!" onClick={() => setMode("manual")}>
                Escribir código
              </button>
              <button className="button button-secondary min-h-14! text-base!" onClick={() => setMode("email")}>
                Buscar por correo
              </button>
            </div>
          </>
        ) : mode === "email" ? (
          <EmailSearch eventId={event.id} onConfirm={submit} onBack={() => setMode("camera")} />
        ) : mode === "manual" ? (
          <form className="sheet panel-body grid gap-4 text-left" onSubmit={e => {
            e.preventDefault();
            void submit(String(new FormData(e.currentTarget).get("code")).trim().toLowerCase());
          }}>
            <label className="field-label">
              Código de entrada
              <input className="field font-mono" name="code" required autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} />
            </label>
            <button className="button min-h-14! text-base!">Validar y registrar acceso</button>
            <button type="button" className="button button-secondary" onClick={() => setMode("camera")}>Volver a la cámara</button>
          </form>
        ) : mode === "pending" ? (
          <p role="status" className="grid aspect-square place-items-center rounded-sheet bg-stage text-2xl font-semibold text-stage-text">
            Validando entrada…
          </p>
        ) : (
          <>
            {mode === "error" ? (
              <p role="alert" className="feedback feedback-error grid aspect-square content-center text-xl font-semibold">
                No pudimos confirmar el acceso. Revisa la conexión y verifica la entrada de nuevo.
              </p>
            ) : <Result result={mode} />}
            <button autoFocus className="button min-h-16! text-xl!" onClick={() => setMode("camera")}>
              {mode === "error" ? "Reintentar" : "Escanear siguiente"} <Arrow />
            </button>
            <button className="button button-secondary" onClick={() => setMode("email")}>Buscar por correo</button>
          </>
        )}
      </div>
    </>
  );
}

function EmailSearch({ eventId, onConfirm, onBack }: {
  eventId: string;
  onConfirm: (match: ScanMatch) => void;
  onBack: () => void;
}) {
  const { client } = useOrganizerSession();
  const [result, setResult] = useState<(ScanMatch & { email: string }) | "pending" | "error" | null>();

  async function search(email: string) {
    setResult("pending");
    try {
      const match = await findScanTicket(client, eventId, email);
      setResult(match && { ...match, email });
    } catch {
      setResult("error");
    }
  }

  const back = <button type="button" className="button button-secondary" onClick={onBack}>Volver a la cámara</button>;
  if (result && typeof result === "object") {
    return (
      <div className="sheet panel-body grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        <div>
          <h3 className="section-title">{result.attendeeName}</h3>
          <p className="text-sm text-muted">{result.email}</p>
          <p className="font-semibold">{result.ticketTypeName}</p>
        </div>
        {result.status === "valid" ? (
          <button className="button min-h-14! text-base!" onClick={() => onConfirm(result)}>Registrar acceso</button>
        ) : (
          <p className="feedback feedback-error font-semibold">Entrada usada. Ya se registró el acceso.</p>
        )}
        <button className="button button-secondary" onClick={() => setResult(undefined)}>Buscar otro correo</button>
        {back}
      </div>
    );
  }

  return (
    <form className="sheet panel-body grid min-w-0 gap-4 text-left" onSubmit={e => {
      e.preventDefault();
      void search(String(new FormData(e.currentTarget).get("email")));
    }}>
      <label className="field-label">
        Correo electrónico del asistente
        <input className="field" name="email" type="email" required autoFocus maxLength={254}
          autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={result === "pending"}
          onChange={() => setResult(undefined)} />
      </label>
      {result === "error" && <p className="feedback feedback-error" role="alert">No pudimos buscar la entrada. Revisa la conexión.</p>}
      {result === null && <p className="text-sm text-muted">No encontramos una entrada con ese correo en este evento.</p>}
      {result === "pending" ? (
        <LoadingStatus label="Buscando entrada…">
          <div className="grid gap-2">
            <span className="skeleton-block h-6 w-2/3" />
            <span className="skeleton-block h-5 w-1/2" />
            <span className="skeleton-block h-14 w-full" />
          </div>
        </LoadingStatus>
      ) : (
        <button className="button min-h-14! text-base!">{result === "error" ? "Reintentar" : "Buscar entrada"}</button>
      )}
      {back}
    </form>
  );
}

const outcomes = {
  valid: { title: "Válida", message: "Acceso registrado", icon: "M5 12l5 5L20 6" },
  used: { title: "Usada", message: "Ya se registró el acceso", icon: "M5 5l14 14M19 5 5 19" },
  not_found: { title: "No encontrada", message: "Verifica el evento y la entrada", icon: "M9 8a3 3 0 1 1 5 2.2c-1.5 1.3-2 1.6-2 3.3M12 18v.1" },
};

function Result({ result }: { result: ScanResult }) {
  const { title, message, icon } = outcomes[result.status];
  return (
    <div className={`grid aspect-square content-center justify-items-center gap-4 rounded-sheet p-5 text-paper [overflow-wrap:anywhere] ${result.status === "valid" ? "bg-success" : "bg-danger"}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-16 sm:size-20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <circle cx="12" cy="12" r="11" />
        <path d={icon} />
      </svg>
      <h3 className="text-[clamp(2.125rem,11vw,4rem)] leading-none font-bold tracking-tight">{title}</h3>
      <p className="text-xl font-semibold">{message}</p>
      {result.status !== "not_found" && (
        <div className="text-lg">
          <p className="font-bold">{result.attendeeName}</p>
          <p>{result.ticketTypeName}</p>
        </div>
      )}
    </div>
  );
}
