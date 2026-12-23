import { EventStage } from "../../components/event-stage";
import { LoadingStatus } from "../ui/event-presentation";

export function OrganizerEventsSkeleton({ showHeading = false }: { showHeading?: boolean }) {
  return (
    <LoadingStatus label="Cargando eventos…">
      {showHeading && (
        <>
          <div className="page-heading">
            <div className="grid gap-2">
              <span className="skeleton-block h-9 w-40" />
              <span className="skeleton-block h-5 w-48" />
            </div>
            <span className="skeleton-block h-11 w-36" />
          </div>
          <div className="ledger-heading">
            <span className="skeleton-block h-6 w-32" />
          </div>
        </>
      )}
      <div className="organizer-event-grid">
        <EventCardSkeleton />
        <EventCardSkeleton className="hidden md:block" />
        <EventCardSkeleton className="hidden xl:block" />
      </div>
    </LoadingStatus>
  );
}

function EventCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`sheet ${className}`}>
      <EventStage className="organizer-event-stage">
        <span className="skeleton-block h-7 w-24" />
        <span className="skeleton-block h-7 w-2/3" />
        <div className="event-facts w-full">
          {[0, 1].map(fact => <div key={fact} className="grid gap-1">
            <span className="skeleton-block h-5 w-28" />
            <span className="skeleton-block h-5 w-4/5" />
          </div>)}
        </div>
      </EventStage>
      <div className="panel-body">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="skeleton-block h-11 w-32" />
          <span className="skeleton-block h-11 w-24" />
        </div>
        <div className="organizer-event-metrics">
          {[0, 1, 2].map(metric => (
            <div key={metric} className="grid gap-2">
              <span className="skeleton-block h-5 w-4/5" />
              <span className="skeleton-block h-6 w-9" />
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="skeleton-block h-5 w-28" />
          <span className="skeleton-block h-11 w-24" />
        </div>
        <span className="skeleton-block mt-3 h-5 w-2/5" />
      </div>
    </div>
  );
}
