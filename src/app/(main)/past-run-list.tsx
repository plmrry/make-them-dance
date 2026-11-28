import React from "react";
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
    .filter((run) => !run.expiredAt || run.expiredAt.getTime() > now)
    .slice(0, runLimit);

  if (!history.length) {
    return (
      <p className="text-center text-muted-foreground">No past runs yet</p>
    );
  }

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 gap-y-1">
      {history.map(({ createdAt, runId }) => {
        const isCurrent = runId === props.currentRunId;
        return (
          <React.Fragment key={runId}>
            <div
              aria-current={isCurrent}
              className="grid place-items-center self-center rounded-full bg-primary px-2 py-3 text-xs leading-0 text-background not-aria-current:invisible"
            >
              {/* <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium whitespace-nowrap text-primary-foreground"> */}
              This Run
              {/* </span> */}
            </div>
            <Link
              aria-current={isCurrent}
              className="flex items-center bg-accent px-3 py-2 font-mono text-sm wrap-anywhere underline decoration-dotted underline-offset-2 not-aria-current:opacity-50"
              href={`/run/${encodeURIComponent(runId)}`}
              prefetch={false}
            >
              {runId}
            </Link>
            <Link
              aria-current={isCurrent}
              className="underline decoration-dotted underline-offset-2 not-aria-current:opacity-50"
              href={`/run/${encodeURIComponent(runId)}`}
              prefetch={false}
            >
              <time
                aria-current={isCurrent}
                className="flex items-center justify-end rounded-r-lg bg-accent px-3 py-2 text-sm whitespace-nowrap text-foreground not-aria-current:opacity-50"
                dateTime={createdAt.toISOString()}
              >
                {formatRelativeTime(createdAt.getTime(), now)}
              </time>
            </Link>
          </React.Fragment>
        );
      })}
    </div>
  );
}
