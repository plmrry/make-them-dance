import React from "react";
import { Checkbox } from "@base-ui/react/checkbox";
import { Check } from "lucide-react";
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
              className="text-right underline decoration-dotted underline-offset-2 not-aria-current:opacity-50 aria-current:font-bold"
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
