const event = {
  title: "Door List Sessions",
  date: "18 de diciembre de 2026",
  dateTime: "2026-12-18",
  venue: "Ciudad de México",
};

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col px-6 py-7 sm:px-12 sm:py-10">
      <header className="mx-auto w-full max-w-6xl">
        <div className="flex items-center justify-between gap-4"><p className="text-xl font-bold tracking-tight">door list<span aria-hidden="true">.</span></p><a href="/organizador" className="text-sm font-medium underline underline-offset-4">Organizador</a></div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center py-14 sm:py-20">
        <article aria-labelledby="event-title" className="ticket grid w-full overflow-hidden rounded-3xl bg-white md:grid-cols-[1fr_20rem]">
          <div className="px-7 py-12 sm:px-14 sm:py-20">
            <p className="mb-4 text-lg font-medium text-muted">¡Te damos la bienvenida a Door List!</p>
            <h1 id="event-title" className="max-w-2xl text-5xl font-bold leading-[1.03] tracking-[-0.055em] sm:text-7xl lg:text-8xl">
              {event.title}
            </h1>
            <dl className="mt-12 grid gap-7 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted">Fecha</dt>
                <dd className="mt-2 text-lg font-medium"><time dateTime={event.dateTime}>{event.date}</time></dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Lugar</dt>
                <dd className="mt-2 text-lg font-medium">{event.venue}</dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center border-t-2 border-dashed border-perforation bg-stub px-7 py-10 sm:px-10 md:border-t-0 md:border-l-2">
            <button type="button" className="min-h-14 w-full cursor-pointer rounded-full bg-ink px-7 py-4 text-lg font-semibold text-white transition-colors hover:bg-button-hover focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none">
              Regístrame
            </button>
          </div>
        </article>
      </main>
    </div>
  );
}
