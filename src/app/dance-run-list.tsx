import type { DanceJobSummary } from "./dance-job";
import type { DanceSpeed } from "./models";

export type RecentDanceRun = DanceJobSummary & { speed: DanceSpeed };

const statusLabels: Record<DanceJobSummary["status"], string> = {
  pending: "Pending",
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
};

export function DanceRunList(props: {
  runs: RecentDanceRun[];
  emptyMessage?: string;
}) {
  if (props.runs.length === 0 && !props.emptyMessage) return null;

  return (
    <section aria-label="Recent runs" className="px-4 py-3 text-sm">
      <h3 className="font-semibold">Recent runs</h3>
      {props.runs.length === 0 ? (
        <p className="mt-2 text-muted-foreground">{props.emptyMessage}</p>
      ) : (
        <ol aria-live="polite" className="mt-2 space-y-2">
          {props.runs.map((run) => (
            <li
              key={run.runId}
              className="flex flex-wrap justify-between gap-x-3"
            >
              <span className="text-muted-foreground">
                {run.speed === "fast" ? "Fast" : "Premium"}
                {" · "}
                <time dateTime={run.createdAt}>
                  {new Date(run.createdAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              </span>
              <span className="font-medium">{statusLabels[run.status]}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
