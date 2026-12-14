import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppFrame } from "./ui/app-frame";
import { Arrow, EventFacts, LoadingStatus, PortalArt, StatePanel } from "./ui/event-presentation";
import { formatShortEventDate } from "../lib/format";
import { registrationPath } from "../lib/event-registration";
import { loadOpenEvents } from "../lib/supabase/server";

export const metadata: Metadata = {
  title: "Eventos | Door List",
  description: "Consulta los eventos con registro abierto en Door List.",
};

export default function Home() {
  return (
    <AppFrame current="events">
      <div className="page-heading">
        <h1 className="page-title">Eventos</h1>
        <p className="text-sm font-medium text-muted">Registro abierto</p>
      </div>
      <Suspense fallback={<EventListSkeleton />}>
        <OpenEvents />
      </Suspense>
    </AppFrame>
  );
}

async function OpenEvents() {
  await connection();
  const events = await loadOpenEvents(new Date());

  if (events === null) {
    return (
      <StatePanel title="No pudimos cargar los eventos" description="Vuelve a intentar para consultar el registro abierto.">
        <a className="button button-secondary" href="/">Reintentar</a>
      </StatePanel>
    );
  }

  const [featured, ...upcoming] = events;

  if (!featured) {
    return <StatePanel title="No hay eventos con registro abierto" description="Los próximos eventos aparecerán aquí cuando puedas registrarte." />;
  }

  return (
    <>
      <article className="event-stage stage-lead view-enter" aria-labelledby={`event-${featured.id}`}>
        <PortalArt />
        <div className="stage-content flex flex-col justify-center">
          <h2 id={`event-${featured.id}`} className="stage-title">{featured.title}</h2>
          <div className="mt-6">
            <EventFacts startsAt={featured.startsAt} venue={featured.venue} />
          </div>
          {featured.description && (
            <p className="stage-meta mt-5 max-w-prose whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">
              {featured.description}
            </p>
          )}
          <Link href={registrationPath(featured.id)} aria-label={`Registrarme en ${featured.title}`} className="button button-admit mt-7 w-fit">
            Registrarme <Arrow />
          </Link>
        </div>
      </article>

      {upcoming.length > 0 && (
        <section aria-labelledby="more-events" className="mt-9 sm:mt-12">
          <h2 id="more-events" className="section-title mb-4">Más eventos</h2>
          <ul className="event-index stagger">
            {upcoming.map(event => {
              const { day, month } = formatShortEventDate(event.startsAt);

              return (
                <li key={event.id} className="event-row">
                  <div className="event-date" aria-hidden="true">
                    <strong className="text-2xl leading-none sm:text-3xl">{day}</strong>
                    <span className="text-sm font-medium">{month}</span>
                  </div>
                  <article aria-labelledby={`event-${event.id}`} className="min-w-0">
                    <h3 id={`event-${event.id}`} className="text-lg font-semibold [overflow-wrap:anywhere]">{event.title}</h3>
                    <div className="mt-3"><EventFacts startsAt={event.startsAt} venue={event.venue} /></div>
                    {event.description && (
                      <p className="mt-3 max-w-prose whitespace-pre-wrap text-muted [overflow-wrap:anywhere]">{event.description}</p>
                    )}
                  </article>
                  <Link href={registrationPath(event.id)} aria-label={`Registrarme en ${event.title}`} className="button button-secondary w-fit">
                    Registrarme <Arrow />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function EventListSkeleton() {
  return (
    <LoadingStatus label="Cargando eventos…">
      <div className="event-stage stage-lead">
        <PortalArt />
        <div className="stage-content flex flex-col justify-center">
          <span className="skeleton-block h-15 w-4/5 max-w-md" />
          <span className="skeleton-block mt-7 h-5 w-3/5 max-w-xs" />
          <span className="skeleton-block mt-8 h-11 w-32" />
        </div>
      </div>
    </LoadingStatus>
  );
}
