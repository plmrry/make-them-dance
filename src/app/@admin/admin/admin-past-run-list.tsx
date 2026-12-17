import Link from "next/link";
import { getDanceMediaUrl } from "../../(main)/dance-media-url";
import { formatRelativeTime } from "../../(main)/format-relative-time";
import { getPreviousRuns } from "../../(main)/get-previous-runs";
import { AdminPastRunPreview } from "./admin-past-run-preview";

export async function AdminPastRunList(props: { currentRunId?: string }) {
  const { history, now } = await getPreviousRuns();
  if (!history) {
    return (
      <p className="text-center text-muted-foreground">
        Workflow history is unavailable.
      </p>
    );
  }

  if (!history.length) {
    return (
      <p className="text-center text-muted-foreground">No workflow runs yet.</p>
    );
  }

  return (
    <div className="grid w-full gap-1">
      {history.map(({ createdAt, dataDeleted, gifUrl, runId, status }) => {
        const isCurrent = runId === props.currentRunId;
        return (
          <Link
            aria-current={isCurrent ? "page" : undefined}
            className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 underline decoration-dotted underline-offset-2 aria-current:font-bold"
            data-button-metric="admin_open_past_run"
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            <AdminPastRunPreview
              key={gifUrl}
              url={gifUrl && getDanceMediaUrl(gifUrl)}
            />
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate">{runId}</span>
              <span className="text-xs text-muted-foreground">
                <span className="capitalize">{status}</span>
                {dataDeleted && " · Data deleted"}
              </span>
            </span>
            <time className="text-end" dateTime={createdAt.toISOString()}>
              {formatRelativeTime(createdAt.getTime(), now)}
            </time>
          </Link>
        );
      })}
    </div>
  );
}
export type AdminPastRunList = typeof AdminPastRunList;
