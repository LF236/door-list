import { AppFrame } from "../../../ui/app-frame";
import { StatePanel } from "../../../ui/event-presentation";
import Registration from "./registration";

const eventIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function RegistrationPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  return (
    <AppFrame>
      {eventIdPattern.test(eventId) ? (
        <Registration key={eventId} eventId={eventId} />
      ) : (
        <StatePanel heading="h1" title="Evento no disponible" />
      )}
    </AppFrame>
  );
}
