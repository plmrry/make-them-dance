import type { NextRequest } from "next/server";
import type { WorkflowFrame } from "#/app/(main)/workflow";
import { streamWorkflowEvents } from "../stream-workflow-events";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents<WorkflowFrame>(
    request,
    runId,
    "frames",
    (frame) => {
      if (typeof frame?.frameNumber !== "number") return undefined;
      return [frame.frameNumber, frame.message];
    },
  );
}
