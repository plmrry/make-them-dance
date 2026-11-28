import type { NextRequest } from "next/server";
import { streamWorkflowEvents } from "#/app/api/stream-workflow-events";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents<string>(
    request,
    runId,
    "original-image",
    (url) => url,
  );
}
