import type { Metadata } from "next";
import { isUuid } from "../../../../lib/uuid";
import OrganizerEventDetails from "./organizer-event-details";

export const metadata: Metadata = { title: "Registros del evento | Door List" };

export default async function OrganizerEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <OrganizerEventDetails key={eventId} eventId={isUuid(eventId) ? eventId.toLowerCase() : null} />;
}
