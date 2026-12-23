import type { ReactNode } from "react";
import { eventTimeZoneLabel, formatEventDate } from "../../lib/format";

export function PortalArt() {
  return (
    <div className="stage-art" aria-hidden="true">
      <div className="portal-frame">
        <span style={{ "--portal-step": 0 } as React.CSSProperties} />
        <span style={{ "--portal-step": 1 } as React.CSSProperties} />
        <span style={{ "--portal-step": 2 } as React.CSSProperties} />
        <span style={{ "--portal-step": 3 } as React.CSSProperties} />
        <span style={{ "--portal-step": 4 } as React.CSSProperties} />
      </div>
    </div>
  );
}

export function Arrow({ className = "action-arrow" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`size-4 shrink-0 ${className}`}>
      <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EventFacts({ startsAt, venue }: { startsAt: string; venue: string }) {
  return (
    <dl className="event-facts">
      <div>
        <dt>Fecha y hora ({eventTimeZoneLabel})</dt>
        <dd><time dateTime={startsAt}>{formatEventDate(startsAt)}</time></dd>
      </div>
      <div><dt>Lugar</dt><dd>{venue}</dd></div>
    </dl>
  );
}

export function StatePanel({ title, description, children, heading: Heading = "h2", alert = false }: {
  title: string;
  description?: string;
  children?: ReactNode;
  heading?: "h1" | "h2";
  alert?: boolean;
}) {
  return (
    <section className="state-panel feedback-enter">
      <span aria-hidden="true" className="state-mark"><span className="wordmark-mark" /></span>
      <Heading className="section-title">{alert ? <span role="alert">{title}</span> : title}</Heading>
      {description && <p className="max-w-prose text-muted">{description}</p>}
      {children}
    </section>
  );
}

export function LoadingStatus({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
