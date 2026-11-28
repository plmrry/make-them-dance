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
