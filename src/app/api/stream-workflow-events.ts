import type { NextRequest } from "next/server";
import { getRun } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";

type WorkflowEventData = { message: string; timestamp?: string } | string;

export async function streamWorkflowEvents<T>(
  request: NextRequest,
  runId: string,
  namespace: string,
  format: (
    entry: T,
    run: ReturnType<typeof getRun>,
  ) => Promise<WorkflowEventData> | WorkflowEventData,
  initialStartIndex = 0,
) {
  const run = getRun(runId);
  const status = await run.status.catch((error) => {
    if (WorkflowRunNotFoundError.is(error)) return null;
    throw error;
  });
  if (!status) return new Response(null, { status: 204 });

  const lastOffset = Number(request.headers.get("last-event-id") || -1);
  const startIndex =
    Number.isSafeInteger(lastOffset + 1) && lastOffset >= 0
      ? lastOffset + 1
      : initialStartIndex;
  const active = status === "pending" || status === "running";
  let readable = run.getReadable<T>({ namespace, startIndex });
  let offset = startIndex;
  if (startIndex < 0 || !active) {
    const tailIndex = await readable.getTailIndex();
    if (startIndex < 0) {
      offset = Math.max(0, tailIndex + 1 + startIndex);
      if (active || status === "cancelled") {
        readable = run.getReadable<T>({ namespace, startIndex: offset });
      }
    }
    if (!active && tailIndex < offset)
      return new Response(null, { status: 204 });
  }

  const encoder = new TextEncoder();
  
  const events = new TransformStream<T, Uint8Array>({
    flush(controller) {
      controller.enqueue(encoder.encode("event: done\ndata: {}\n\n"));
    },
    async transform(entry, controller) {
      const data = await format(entry, run);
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
