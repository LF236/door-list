import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppFrame } from "./ui/app-frame";
import { Arrow, EventFacts, LoadingStatus, PortalArt, StatePanel } from "./ui/event-presentation";
import { eventTimeZone, isRegistrationDay, registrationPath } from "./event-registration";

export const metadata: Metadata = {
  title: "Eventos | Door List",
  description: "Consulta los eventos con registro abierto en Door List.",
};

type PublicEvent = {
  id: string;
  title: string;
  starts_at: string;
  venue: string;
  description: string;
};

async function loadOpenEvents(now: Date): Promise<PublicEvent[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  try {
    const endpoint = new URL("/rest/v1/events", url);
    endpoint.search = new URLSearchParams({
      select: "id,title,starts_at,venue,description",
      status: "eq.publicado",
      order: "starts_at.asc,id.asc",
      limit: "100",
    }).toString();

    const events: PublicEvent[] = [];
    const signal = AbortSignal.timeout(8000);
    let offset = 0;

    while (true) {
      endpoint.searchParams.set("offset", String(offset));
      const response = await fetch(endpoint.toString(), {
        cache: "no-store",
        headers: { apikey: key },
        signal,
      });
      if (!response.ok) return null;

      const page: PublicEvent[] = await response.json();
      if (page.length === 0) return events;
      events.push(...page.filter(event => isRegistrationDay(event.starts_at, now)));
      offset += page.length;
    }
  } catch {
    return null;
  }
}

const shortEventDate = new Intl.DateTimeFormat("es-MX", {
  timeZone: eventTimeZone,
  month: "short",
  day: "numeric",
});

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
            <EventFacts startsAt={featured.starts_at} venue={featured.venue} />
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
              const parts = shortEventDate.formatToParts(new Date(event.starts_at));
              const day = parts.find(part => part.type === "day")?.value;
              const month = parts.find(part => part.type === "month")?.value;

              return (
                <li key={event.id} className="event-row">
                  <div className="event-date" aria-hidden="true">
                    <strong className="text-2xl leading-none sm:text-3xl">{day}</strong>
                    <span className="text-sm font-medium">{month}</span>
                  </div>
                  <article aria-labelledby={`event-${event.id}`} className="min-w-0">
                    <h3 id={`event-${event.id}`} className="text-lg font-semibold [overflow-wrap:anywhere]">{event.title}</h3>
                    <div className="mt-3"><EventFacts startsAt={event.starts_at} venue={event.venue} /></div>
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
