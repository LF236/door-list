import type { Metadata } from "next";
import OrganizerEvents from "./organizer-events";

export const metadata: Metadata = { title: "Panel del organizador | Door List" };

export default function DashboardPage() {
  return <OrganizerEvents />;
}
