"use client";

import type { Session } from "@supabase/supabase-js";
import { useSelectedLayoutSegment } from "next/navigation";
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { EventStage } from "../../components/event-stage";
import { createOrganizerClient } from "../../lib/supabase/browser";
import { AppFrame } from "../ui/app-frame";
import { Arrow, LoadingStatus, StatePanel } from "../ui/event-presentation";
import { OrganizerEventsSkeleton } from "./organizer-events-skeleton";

const client = createOrganizerClient();
const OrganizerContext = createContext<{ client: NonNullable<typeof client>; session: Session } | null>(null);

export function useOrganizerSession() {
  const context = useContext(OrganizerContext);
  if (!context) throw new Error("An organizer session is required.");
  return context;
}

export function OrganizerSession({ children, scan = false }: { children: ReactNode; scan?: boolean }) {
  const title = scan ? "Control de acceso" : "Panel del organizador";
  const isEventsPage = useSelectedLayoutSegment() === null;
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!client) return;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { error } = await client.auth.signInWithPassword({
        email: String(form.get("email")),
        password: String(form.get("password")),
      });
      if (error?.code === "invalid_credentials") {
        setError("Revisa el correo y la contraseña e intenta de nuevo.");
      } else if (error) {
        throw error;
      }
    } catch {
      setError("No pudimos iniciar sesión. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!client || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    } catch {
      setError("No pudimos cerrar la sesión. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  const feedback = error && <p role="alert" className="feedback feedback-enter feedback-error text-sm">{error}</p>;

  return (
    <AppFrame current="organizer" headerAction={session && (
      <button type="button" className="action-link" disabled={busy} onClick={() => void signOut()}>Cerrar sesión</button>
    )}>
      {!client ? (
        <StatePanel heading="h1" title={title} description="Configura las variables públicas de Supabase para usar el panel." />
      ) : loading ? (
        isEventsPage && !scan ? <OrganizerEventsSkeleton showHeading /> : <OrganizerSkeleton label={scan ? "Cargando acceso…" : "Cargando panel del organizador…"} />
      ) : session ? (
        <OrganizerContext.Provider key={session.user.id} value={{ client, session }}>
          {feedback && <div className="mb-5">{feedback}</div>}
          {children}
        </OrganizerContext.Provider>
      ) : (
        <div className="registration-grid">
          <EventStage className="view-enter">
            <h1 className="stage-title">{title}</h1>
          </EventStage>
          <section className="sheet" aria-labelledby="organizer-sign-in">
            <div className="panel-heading"><h2 id="organizer-sign-in" className="section-title">Inicia sesión</h2></div>
            <form onSubmit={signIn} aria-busy={busy} className="panel-body grid gap-4">
              <label className="field-label">
                Correo electrónico
                <input name="email" className="field" type="email" required autoComplete="email" />
              </label>
              <label className="field-label">
                Contraseña
                <input name="password" className="field" type="password" required autoComplete="current-password" />
              </label>
              {feedback}
              <button disabled={busy} className="button">{busy ? "Iniciando sesión…" : "Entrar"} <Arrow /></button>
            </form>
          </section>
        </div>
      )}
    </AppFrame>
  );
}

export function OrganizerSkeleton({ label }: { label: string }) {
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
