import type { ReactNode } from "react";
import { PortalArt } from "../app/ui/event-presentation";

export function EventStage({ children, className = "", contentClassName = "" }: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <header className={`event-stage ${className}`}>
      <PortalArt />
      <div className={`stage-content ${contentClassName}`}>{children}</div>
    </header>
  );
}
