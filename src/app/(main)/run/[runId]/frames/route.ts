import type { NextRequest } from "next/server";
import type { WorkflowLogEntry } from "#/app/(main)/workflow";
import { streamWorkflowEvents } from "#/app/api/stream-workflow-events";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents<WorkflowLogEntry>(
    request,
    runId,
    "frames",
    (frame) => frame.message,
  );
}
