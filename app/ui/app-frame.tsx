import Link from "next/link";
import type { ReactNode } from "react";

export function AppFrame({
  children,
  headerAction,
  current,
}: {
  children: ReactNode;
  headerAction?: ReactNode;
  current?: "events" | "organizer";
}) {
  return (
    <div className="app-frame">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-control focus:bg-paper focus:p-3">
        Saltar al contenido
      </a>
      <header className="app-header">
        <Link href="/" className="wordmark"><span aria-hidden="true" className="wordmark-mark" />door list.</Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-1 sm:gap-2">
          <Link href="/" className="nav-link" data-active={current !== "organizer"} aria-current={current === "events" ? "page" : undefined}>
            Eventos
          </Link>
          <Link href="/organizador" className="nav-link" data-active={current === "organizer"} aria-current={current === "organizer" ? "page" : undefined}>
            Organizador
          </Link>
        </nav>
        {headerAction && <div className="ml-auto">{headerAction}</div>}
      </header>
      <main id="main" tabIndex={-1} className="app-main">{children}</main>
    </div>
  );
}
