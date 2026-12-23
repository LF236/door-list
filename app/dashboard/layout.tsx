import type { ReactNode } from "react";
import { OrganizerSession } from "./organizer-session";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <OrganizerSession>{children}</OrganizerSession>;
}
