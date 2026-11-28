import type { NextRequest } from "next/server";
import * as d3 from "d3";
import { getRun } from "workflow/api";

type WorkflowEventData = readonly (number | string)[] | string;
const recentStartIndex = -500;

export async function streamWorkflowEvents<T>(
  request: NextRequest,
  runId: string,
  namespace: string,
  format: (
    entry: T,
    run: ReturnType<typeof getRun>,
    offset: number,
  ) => Promise<WorkflowEventData> | WorkflowEventData,
) {
  const run = getRun(runId);
  const status = await run.status;
  const tailIndex = await run
    .getReadable({ namespace, startIndex: recentStartIndex })
    .getTailIndex();
  const lastOffset = Number(request.headers.get("last-event-id") || -1);
  let offset =
    Number.isSafeInteger(lastOffset + 1) && lastOffset >= 0
      ? lastOffset + 1
      : (d3.max([0, tailIndex + 1 + recentStartIndex]) ?? 0);
  const active = status === "pending" || status === "running";
  if (!active && tailIndex < offset) return new Response(null, { status: 204 });

  const readable = run.getReadable<T>({ namespace, startIndex: offset });
  const encoder = new TextEncoder();

  const events = new TransformStream<T, Uint8Array>({
    flush(controller) {
      controller.enqueue(encoder.encode("event: done\ndata: {}\n\n"));
    },
    async transform(entry, controller) {
      const data = await format(entry, run, offset);
      controller.enqueue(
        encoder.encode(`id: ${offset}\ndata: ${JSON.stringify(data)}\n\n`),
      );
      offset++;
    },
  });

  return new Response(
    readable.pipeThrough(events, { signal: request.signal }),
    {
      headers: {
        "Cache-Control": "no-cache",
        "Content-Type": "text/event-stream",
      },
    },
  );
}
