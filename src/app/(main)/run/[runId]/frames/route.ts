import type { NextRequest } from "next/server";
import { getRun } from "workflow/api";
import type { WorkflowFrame } from "#/app/(main)/workflow";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;
  const run = getRun(runId);
  const readable = run.getReadable<WorkflowFrame>({ namespace: "frames" });
  const encoder = new TextEncoder();
  const body = readable.pipeThrough(
    new TransformStream<WorkflowFrame, Uint8Array>({
      transform(frame, controller) {
        controller.enqueue(encoder.encode(`${JSON.stringify(frame)}\n`));
      },
    }),
    { signal: request.signal },
  );

  return new Response(body, {
    headers: {
      "Cache-Control": "no-cache",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Workflow-Run-Id": run.runId,
    },
  });
}
export type GET = typeof GET;
