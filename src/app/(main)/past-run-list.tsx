import { io } from "next/cache";
import Link from "next/link";
import { getRun } from "workflow/api";
import { hydrateData, observabilityRevivers } from "workflow/observability";
import { getWorld } from "workflow/runtime";
import { formatRelativeTime } from "./format-relative-time";
import { PastRunPreview } from "./past-run-preview";
import { makeThemDanceWorkflow } from "./workflow";

const { workflowId } = makeThemDanceWorkflow as {
  workflowId: string;
} & typeof makeThemDanceWorkflow;

async function getGifUrl(runId: string, output: unknown) {
  let result = hydrateData(output, observabilityRevivers);
  if (result instanceof Uint8Array) result = await getRun(runId).returnValue;
  if (
    typeof result === "object" &&
    result !== null &&
    "gif" in result &&
    typeof result.gif === "string"
  )
    return result.gif;
}

async function listCompletedRuns(now: number) {
  const world = await getWorld();
  const history: { createdAt: Date; gifUrl?: string; runId: string }[] = [];
  let cursor: string | undefined;

  do {
    const page = await world.runs.list({
      pagination: { cursor, limit: 1000, sortOrder: "desc" },
      resolveData: "all",
      status: "completed",
      workflowName: workflowId,
    });
    const completed = page.data.filter(
      (run) =>
        run.status === "completed" &&
        run.output != null &&
        (!run.expiredAt || run.expiredAt.getTime() > now),
    );
    history.push(
      ...(await Promise.all(
        completed.map(async ({ createdAt, output, runId }) => ({
          createdAt,
          gifUrl: await getGifUrl(runId, output).catch(() => undefined),
          runId,
        })),
      )),
    );
    cursor = page.hasMore ? (page.cursor ?? undefined) : undefined;
  } while (cursor);

  return history;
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
      <p className="text-center text-muted-foreground">
        Workflow history is unavailable.
      </p>
    );
  }

  if (!history.length) {
    return (
      <p className="text-center text-muted-foreground">
        No successful workflows yet.
      </p>
    );
  }

  return (
    <div className="grid w-full gap-1">
      {history.map(({ createdAt, gifUrl, runId }) => {
        const isCurrent = runId === props.currentRunId;
        return (
          <Link
            aria-current={isCurrent ? "page" : undefined}
            className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 underline decoration-dotted underline-offset-2 aria-current:font-bold"
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            <PastRunPreview key={gifUrl} url={gifUrl} />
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
