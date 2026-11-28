import type { NextRequest } from "next/server";
import type { WorkflowFrame, WorkflowLogEntry } from "#/app/(main)/workflow";
import { streamWorkflowEvents } from "../stream-workflow-events";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents<WorkflowFrame | WorkflowLogEntry>(
    request,
    runId,
    "frames",
    (frame, _run, offset) => {
      if ("frameNumber" in frame) return [frame.frameNumber, frame.message];

      const parts = URL.parse(frame.message)?.pathname.split("/");
      const frameNumber =
        parts?.at(-3) === "dance-frames" ? Number(parts.at(-1)) : 0;
      return [
        Number.isSafeInteger(frameNumber) && frameNumber > 0
          ? frameNumber
          : offset + 1,
        frame.message,
      ];
    },
  );
}
