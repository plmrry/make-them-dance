import type { NextRequest } from "next/server";
import type { WorkflowLog } from "#/app/(main)/workflow";
import { streamWorkflowEvents } from "../stream-workflow-events";

function parseStoredLog(log: unknown): undefined | WorkflowLog {
  if (typeof log !== "string") return undefined;

  try {
    const fields: unknown = JSON.parse(log);
    if (!Array.isArray(fields) || fields.length !== 3) return undefined;

    const [timestamp, category, message] = fields;
    if (typeof timestamp !== "string" || typeof message !== "string") {
      return undefined;
    }
    if (
      category === "Agent" ||
      category === "Sandbox" ||
      category === "Step" ||
      category === "Workflow"
    ) {
      return [timestamp, category, message];
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents(request, runId, "logs", parseStoredLog);
}
