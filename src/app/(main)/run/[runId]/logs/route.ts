import type { NextRequest } from "next/server";
import { getRun } from "workflow/api";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;
  const run = getRun(runId);
  const readable = run.getReadable<string>({ namespace: "logs" });
  const body = readable
    .pipeThrough(
      new TransformStream<string, string>({
        transform(log, controller) {
          controller.enqueue(log.endsWith("\n") ? log : `${log}\n`);
        },
      }),
      { signal: request.signal },
    )
    .pipeThrough(new TextEncoderStream());

  return new Response(body, {
    headers: {
      "Cache-Control": "no-cache",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Workflow-Run-Id": run.runId,
    },
  });
}
export type GET = typeof GET;
