import type { WorkflowRun } from "workflow/api";
import { io } from "next/cache";
import Link from "next/link";
import { getRun } from "workflow/api";
import { getWorld } from "workflow/runtime";
import { formatRelativeTime } from "../format-relative-time";
import { makeThemDanceWorkflow } from "../workflow";
import { AdminPastRunPreview } from "./admin-past-run-preview";

const { workflowId } = makeThemDanceWorkflow as {
  workflowId: string;
} & typeof makeThemDanceWorkflow;

async function getGifUrl(runId: string) {
  const result = await getRun(runId).returnValue;
  if (
    typeof result === "object" &&
    result !== null &&
    "gif" in result &&
    typeof result.gif === "string"
  )
    return result.gif;
}

async function listWorkflowRuns(now: number) {
  const world = await getWorld();
  const workflowHistory: {
    createdAt: Date;
    gifUrl?: string;
    runId: string;
    status: WorkflowRun["status"];
  }[] = [];
  let cursor: string | undefined;

  do {
    const page = await world.runs.list({
      pagination: { cursor, limit: 100, sortOrder: "desc" },
      resolveData: "all",
      workflowName: workflowId,
    });
    const promises = page.data.map((run) => {
      if (
        run.status === "completed" &&
        run.output != null &&
        (!run.expiredAt || run.expiredAt.getTime() > now)
      ) {
        return getGifUrl(run.runId);
      }
    });
    const settled = await Promise.allSettled(promises);
    for (const [index, result] of settled.entries()) {
      const { createdAt, runId, status } = page.data[index];
      workflowHistory.push({
        createdAt,
        gifUrl: result.status === "fulfilled" ? result.value : undefined,
        runId,
        status,
      });
    }
    cursor = page.hasMore ? (page.cursor ?? undefined) : undefined;
  } while (cursor);

  return workflowHistory;
}

export async function AdminPastRunList(props: { currentRunId?: string }) {
  await io();
  const now = Date.now();
  const history = await listWorkflowRuns(now).catch((error) => {
    console.error("Could not list workflow runs", error);
    return null;
  });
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
      {history.map(({ createdAt, gifUrl, runId, status }) => {
        const isCurrent = runId === props.currentRunId;
        return (
          <Link
            aria-current={isCurrent ? "page" : undefined}
            className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 underline decoration-dotted underline-offset-2 aria-current:font-bold"
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            <AdminPastRunPreview key={gifUrl} url={gifUrl} />
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate">{runId}</span>
              <span className="text-xs text-muted-foreground capitalize">
                {status}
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
