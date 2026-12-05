import { NextRequest } from "next/server";
import { getRun } from "workflow/api";

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;
  const run = getRun(runId);

  const readable = run.getReadable<string>({ namespace: "logs" });

  // const piped = readable.pipeThrough(
  //   new TransformStream<string, string>({
  //     transform(chunk, controller) {
  //       controller.enqueue(`${JSON.stringify(chunk)}\n`);
  //     },
  //   }),
  // );
  // .pipeThrough(new TextEncoderStream());

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Workflow-Run-Id": run.runId,
    },
  });
}
