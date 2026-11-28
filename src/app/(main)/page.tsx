import React from "react";
import { getRun } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import type { WorkflowLogEntry } from "./workflow";
import { debug } from "./debug";

export default function Page(
  props: PageProps<"/" | "/image/[etag]" | "/image/[etag]/run/[runId]">,
) {
  return (
    <React.Suspense name="Main">
      {props.params.then((params: { etag?: string; runId?: string }) => (
        <Main etag={params.etag} runId={params.runId} />
      ))}
    </React.Suspense>
  );
}

export async function Main(props: { etag?: string; runId?: string }) {
  debug("Rendering Main with runId:", props.runId);
  debug("Rendering Main with etag:", props.etag);

  return (
    <>
      <div>
        <span>ETag: </span>
        {props.etag ?? (
          <span className="text-muted-foreground">Not available</span>
        )}
      </div>
      <div>
        <span>Workflow Run ID: </span>
        {props.runId ?? (
          <span className="text-muted-foreground">Not available</span>
        )}
      </div>
      <div className="w-full space-y-2">
        <h2 className="font-semibold">Workflow Logs</h2>
        <div
          aria-label="Workflow logs"
          className="h-50 w-full overflow-y-auto border border-muted-foreground/50 p-3 whitespace-pre-wrap"
          role="region"
          tabIndex={0}
        >
          <React.Suspense fallback={null}>
            <WorkflowLogs runId={props.runId} />
          </React.Suspense>
        </div>
      </div>
    </>
  );
}

async function WorkflowLogs(props: { runId?: string }) {
  if (!props.runId) return null;

  const run = getRun(props.runId);
  const status = await run.status.catch((error) => {
    if (WorkflowRunNotFoundError.is(error)) return null;
    throw error;
  });
  if (!status) return null;

  const stream = run.getReadable<string | WorkflowLogEntry>({
    namespace: "logs",
    startIndex: 0,
  });
  if (
    status !== "pending" &&
    status !== "running" &&
    (await stream.getTailIndex()) < 0
  ) {
    return null;
  }

  const logs: (string | WorkflowLogEntry)[] = [];
  for await (const log of stream) {
    logs.push(log);
  }

  const legacyTimestamp = logs.some((log) => typeof log === "string")
    ? (await run.startedAt)?.toISOString()
    : undefined;

  return logs
    .map((log, offset) => {
      const entry =
        typeof log === "string"
          ? { message: log, timestamp: legacyTimestamp }
          : log;
      return `[${offset}] ${entry.timestamp ?? "Timestamp unavailable"} ${entry.message}`;
    })
    .reverse()
    .join("\n");
}
