import type { NextRequest } from "next/server";
import { getRun } from "workflow/api";
import type { WorkflowOutput } from "#/app/(main)/workflow";
import { getVisibleDanceRun } from "#/app/(main)/get-visible-dance-run";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;
  if (!(await getVisibleDanceRun(runId)))
    return new Response(null, {
      headers: { "Cache-Control": "private, no-store" },
      status: 404,
    });
  const run = getRun(runId);
  const readable = run.getReadable<string | WorkflowOutput>({
    namespace: "output",
  });
  const body = readable
    .pipeThrough(
      new TransformStream<string | WorkflowOutput, string>({
        transform(message, controller) {
          controller.enqueue(`${JSON.stringify(message)}\n`);
        },
      }),
      { signal: request.signal },
    )
    .pipeThrough(new TextEncoderStream());

  return new Response(body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Workflow-Run-Id": run.runId,
    },
  });
}
export type GET = typeof GET;
