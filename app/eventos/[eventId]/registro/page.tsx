import Link from "next/link";
import Registration from "./registration";

const eventIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function RegistrationPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  return (
    <div className="mx-auto min-h-svh max-w-6xl px-6 py-8 sm:px-10">
      <header>
        <Link href="/" className="text-xl font-bold tracking-tight">door list.</Link>
      </header>
      <main className="py-12 sm:py-20">
        {eventIdPattern.test(eventId) ? (
          <Registration key={eventId} eventId={eventId} />
        ) : (
          <h1 className="text-3xl font-bold">Evento no disponible</h1>
        )}
      </main>
    </div>
  );
}
