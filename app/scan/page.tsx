import type { Metadata } from "next";
import { OrganizerSession } from "../dashboard/organizer-session";
import { Scan } from "./scan";

export const metadata: Metadata = { title: "Control de acceso | Door List" };

export default async function ScanPage({ searchParams }: {
  searchParams: Promise<{ eventId?: string | string[] }>;
}) {
  const { eventId } = await searchParams;
  return (
    <OrganizerSession scan>
      <Scan eventId={typeof eventId === "string" ? eventId : undefined} />
    </OrganizerSession>
  );
}
