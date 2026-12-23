"use client";

import { useEffect, useState } from "react";
import type { DailyRegistrationsResponse } from "../../lib/daily-registrations";
import type { OrganizerEvent } from "../../lib/events";
import { eventTimeZoneLabel, formatCalendarDate, formatNumber } from "../../lib/format";
import { LoadingStatus } from "../ui/event-presentation";
import { useOrganizerSession } from "./organizer-session";

export function DailyRegistrationsChart({ events }: { events: OrganizerEvent[] }) {
  const [selectedId, setSelectedId] = useState("");
  const published = events.filter(event => event.status === "publicado");
  const event = published.find(item => item.id === selectedId) ?? published[0];

  return (
    <section className="sheet mb-6 min-w-0 overflow-hidden" aria-labelledby="daily-registrations">
      <div className="panel-heading flex flex-wrap items-end justify-between gap-4">
        <h2 id="daily-registrations" className="section-title">Registros por día</h2>
        {event && (
          <label className="field-label min-w-0 max-w-full">
            Evento
            <select className="field min-w-0" value={event.id} onChange={change => setSelectedId(change.target.value)}>
              {published.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
        )}
      </div>
      {event
        ? <DailyRegistrations key={event.id} eventId={event.id} />
        : <p className="panel-body text-sm text-muted">Aún no tienes eventos publicados.</p>}
    </section>
  );
}

function DailyRegistrations({ eventId }: { eventId: string }) {
  const { session } = useOrganizerSession();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<DailyRegistrationsResponse | "error" | null>(null);
  const token = session.access_token;

  useEffect(() => {
    const request = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/eventos/${eventId}/registros-por-dia`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: request.signal,
        });
        if (!response.ok) throw new Error("Daily registrations request failed.");
        const data: DailyRegistrationsResponse = await response.json();
        if (!request.signal.aborted) setResult(data);
      } catch {
        if (!request.signal.aborted) setResult("error");
      }
    }
    void load();
    return () => request.abort();
  }, [eventId, token, attempt]);

  if (result === "error") {
    return (
      <div className="panel-body grid justify-items-start gap-3">
        <p role="alert" className="text-sm text-muted">No pudimos cargar los registros por día.</p>
        <button type="button" className="button button-secondary" onClick={() => {
          setResult(null);
          setAttempt(value => value + 1);
        }}>Reintentar</button>
      </div>
    );
  }

  if (!result) {
    return (
      <LoadingStatus label="Cargando registros por día…">
        <div className="panel-body grid gap-3">
          <span className="skeleton-block h-5 w-3/5" />
          <span className="skeleton-block h-5 w-4/5" />
          <span className="skeleton-block h-5 w-2/5" />
        </div>
      </LoadingStatus>
    );
  }

  if (result.days.length === 0) {
    return <p className="panel-body text-sm text-muted">Aún no hay registros para este evento.</p>;
  }

  const max = result.days.reduce((highest, day) => Math.max(highest, day.count), 1);
  return (
    <figure className="panel-body">
      <figcaption id="daily-registrations-zone" className="mb-3 text-sm text-muted">{eventTimeZoneLabel}</figcaption>
      <div className="max-h-80 overflow-y-auto" tabIndex={0} role="region" aria-labelledby="daily-registrations daily-registrations-zone">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="border-b border-line text-muted">
              <th scope="col" className="pb-2 pr-2 text-left font-medium">Fecha</th>
              <th scope="col" className="pb-2 pr-2 text-right font-medium">Registros</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.days.map(({ date, count }) => (
              <tr key={date}>
                <th scope="row" className="whitespace-nowrap py-2 pr-2 text-left font-medium">
                  <time dateTime={date}>{formatCalendarDate(date)}</time>
                </th>
                <td className="w-full py-2 pr-2">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className="h-3 flex-1 rounded-control bg-canvas">
                      <span className="block h-full rounded-control bg-action" style={{ width: `${count / max * 100}%` }} />
                    </span>
                    <span className="min-w-[6ch] text-right">{formatNumber(count)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
