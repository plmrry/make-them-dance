import type { NextRequest } from "next/server";
import type { WorkflowLogEntry } from "#/app/(main)/workflow";
import { streamWorkflowEvents } from "../../stream-workflow-events";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents<string | WorkflowLogEntry>(
    request,
    runId,
    "logs",
    async (log, run) =>
      typeof log === "string"
        ? { message: log, timestamp: (await run.startedAt)?.toISOString() }
        : log,
    -500,
  );
}
