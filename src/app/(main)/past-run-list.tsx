import { io } from "next/cache";
import Link from "next/link";
import { getWorld } from "workflow/runtime";
import { formatRelativeTime } from "./format-relative-time";
import { makeThemDanceWorkflow } from "./workflow";

const { workflowId } = makeThemDanceWorkflow as {
  workflowId: string;
} & typeof makeThemDanceWorkflow;
const runLimit = 20;

async function listCompletedRuns() {
  const world = await getWorld();
  const history: { createdAt: Date; runId: string }[] = [];
  let cursor: string | undefined;
  do {
    const page = await world.runs.list({
      pagination: { cursor, limit: runLimit, sortOrder: "desc" },
      resolveData: "all",
      status: "completed",
      workflowName: workflowId,
    });
    const now = Date.now();
    for (const run of page.data) {
      if (
        run.status !== "completed" ||
        run.output == null ||
        (run.expiredAt && run.expiredAt.getTime() <= now)
      )
        continue;
      history.push({ createdAt: run.createdAt, runId: run.runId });
      if (history.length === runLimit) return history;
    }
    cursor = page.hasMore ? (page.cursor ?? undefined) : undefined;
  } while (cursor);
  return history;
}

export async function PastRunList(props: { currentRunId?: string }) {
  await io();
  const history = await listCompletedRuns().catch((error) => {
    console.error("Could not list past runs", error);
    return null;
  });
  if (!history) {
    return (
      <p className="text-center text-muted-foreground">Past runs unavailable</p>
    );
  }

  const now = Date.now();

  if (!history.length) {
    return (
      <p className="text-center text-muted-foreground">No past runs yet</p>
    );
  }

  return (
    <div className="grid w-full gap-1">
      {history.map(({ createdAt, runId }) => {
        const isCurrent = runId === props.currentRunId;
        return (
          <Link
            aria-current={isCurrent ? "page" : undefined}
            className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 underline decoration-dotted underline-offset-2 aria-current:font-bold"
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            <span className="truncate">{runId}</span>
            <time className="text-end" dateTime={createdAt.toISOString()}>
              {formatRelativeTime(createdAt.getTime(), now)}
            </time>
          </Link>
        );
      })}
    </div>
  );
}
