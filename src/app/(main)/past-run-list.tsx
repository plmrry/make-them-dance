import { io } from "next/cache";
import Link from "next/link";
import React from "react";
import { getWorld } from "workflow/runtime";
import { formatRelativeTime } from "./format-relative-time";
import { makeThemDanceWorkflow } from "./workflow";

const { workflowId } = makeThemDanceWorkflow as {
  workflowId: string;
} & typeof makeThemDanceWorkflow;
async function listCompletedRuns(now: number) {
  const world = await getWorld();
  const runs: { createdAt: Date; runId: string }[] = [];
  let cursor: string | undefined;

  do {
    const page = await world.runs.list({
      pagination: { cursor, limit: 100, sortOrder: "desc" },
      resolveData: "none",
      status: "completed",
      workflowName: workflowId,
    });
    for (const run of page.data) {
      if (run.expiredAt && run.expiredAt.getTime() <= now) continue;
      runs.push({ createdAt: run.createdAt, runId: run.runId });
    }
    cursor = page.hasMore ? (page.cursor ?? undefined) : undefined;
  } while (cursor);

  return runs;
}

export async function PastRunList(props: { currentRunId?: string }) {
  await io();
  const now = Date.now();
  const history = await listCompletedRuns(now).catch((error) => {
    console.error("Could not list successful workflows", error);
    return null;
  });
  if (!history) {
    return (
      <p className="text-center text-muted-foreground">Workflow history is unavailable.</p>
    );
  }

  if (!history.length) {
    return (
      <p className="text-center text-muted-foreground">No successful workflows yet.</p>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] place-content-center gap-x-4 gap-y-1">
      {history.map(({ createdAt, runId }) => {
        const isCurrent = runId === props.currentRunId;
        return (
          <React.Fragment key={runId}>
            <Link
              aria-current={isCurrent}
              className="truncate underline decoration-dotted underline-offset-2 not-aria-current:opacity-50 aria-current:font-bold"
              href={`/run/${encodeURIComponent(runId)}`}
              prefetch={false}
            >
              {runId}
            </Link>
            <Link
              aria-current={isCurrent}
              className="text-end underline decoration-dotted underline-offset-2 not-aria-current:opacity-50 aria-current:font-bold"
              href={`/run/${encodeURIComponent(runId)}`}
              prefetch={false}
              scroll={false}
            >
              <time dateTime={createdAt.toISOString()}>
                {formatRelativeTime(createdAt.getTime(), now)}
              </time>
            </Link>
          </React.Fragment>
        );
      })}
    </div>
  );
}
