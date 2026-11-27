import type { DanceJobSummary } from "./dance-job";
import type { DanceSpeed } from "./models";

export type RecentDanceRun = { speed: DanceSpeed } & DanceJobSummary;

const statusLabels: Record<DanceJobSummary["status"], string> = {
  cancelled: "Cancelled",
  completed: "Completed",
  failed: "Failed",
  pending: "Pending",
  running: "Running",
};

export function DanceRunList(props: {
  emptyMessage?: string;
  runs: RecentDanceRun[];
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
              className="flex flex-wrap justify-between gap-x-3"
              key={run.runId}
            >
              <span className="text-muted-foreground">
                {run.speed === "fast" ? "Fast" : "Premium"}
                {" · "}
                <time dateTime={run.createdAt}>
                  {new Date(run.createdAt).toLocaleString(undefined, {
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    month: "short",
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
