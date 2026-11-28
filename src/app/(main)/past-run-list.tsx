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
  const { data } = await world.runs.list({
    pagination: { limit: runLimit + 1, sortOrder: "desc" },
    resolveData: "none",
    status: "completed",
    workflowName: workflowId,
  });
  return data;
}

export async function PastRunList(props: { currentRunId?: string }) {
  await io();
  const runs = await listCompletedRuns().catch((error) => {
    console.error("Could not list past runs", error);
    return null;
  });
  if (!runs) {
    return (
      <p className="text-center text-muted-foreground">Past runs unavailable</p>
    );
  }

  const now = Date.now();
  const history = runs
    .filter(
      (run) =>
        run.runId !== props.currentRunId &&
        (!run.expiredAt || run.expiredAt.getTime() > now),
    )
    .slice(0, runLimit);

  if (!history.length) {
    return (
      <p className="text-center text-muted-foreground">No past runs yet</p>
    );
  }

  return (
    <ul className="grid gap-3">
      {history.map(({ createdAt, runId }) => (
        <li
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
          key={runId}
        >
          <Link
            className="font-mono text-sm wrap-anywhere underline"
            href={`/run/${encodeURIComponent(runId)}`}
            prefetch={false}
          >
            {runId}
          </Link>
          <time
            className="text-sm text-muted-foreground"
            dateTime={createdAt.toISOString()}
          >
            {formatRelativeTime(createdAt.getTime(), now)}
          </time>
        </li>
      ))}
    </ul>
  );
}
