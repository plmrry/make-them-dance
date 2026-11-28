import type { NextRequest } from "next/server";
import type { WorkflowLog, WorkflowLogEntry } from "#/app/(main)/workflow";
import { streamWorkflowEvents } from "#/app/api/stream-workflow-events";

function parseStoredLog(log: string): undefined | WorkflowLog {
  if (!log.startsWith("[")) return undefined;

  try {
    const fields: unknown = JSON.parse(log);
    if (!Array.isArray(fields)) return undefined;

    const [first, category, message, legacyTimestamp] = fields;
    if (typeof first !== "string" || typeof message !== "string") {
      return undefined;
    }
    if (
      fields.length === 3 &&
      (category === "Agent" ||
        category === "Sandbox" ||
        category === "Step" ||
        category === "Workflow")
    ) {
      return [first, category, message];
    }
    if (
      fields.length === 4 &&
      (category === "Agent" || category === "Step") &&
      typeof legacyTimestamp === "string"
    ) {
      return readLegacyLog(
        `${first}: ${category}: ${message}`,
        legacyTimestamp,
      );
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function readLegacyLog(message: string, timestamp = ""): WorkflowLog {
  const frame = /^(Image +\d+): (Step|Agent): /.exec(message);
  if (frame) {
    const [prefix, scope, category] = frame;
    return [
      timestamp,
      category === "Agent" ? "Agent" : "Step",
      `${scope}: ${message.slice(prefix.length)}`,
    ];
  }

  const body = message.replace(/^(?:Workflow: )?(?:Step: )?/, "");
  switch (body) {
    case "Complete.":
      return [timestamp, "Workflow", "Complete."];
    case "Preparing sandbox.":
      return [timestamp, "Sandbox", "Preparing."];
    case "Sandbox ready.":
      return [timestamp, "Sandbox", "Ready."];
    case "Started.":
      return [timestamp, "Workflow", "Started."];
    case "Workflow complete.":
      return [timestamp, "Workflow", "Complete."];
    case "Workflow started.":
      return [timestamp, "Workflow", "Started."];
    default:
      return [timestamp, "Step", body];
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  return streamWorkflowEvents<string | WorkflowLogEntry>(
    request,
    runId,
    "logs",
    async (log, run) => {
      if (typeof log !== "string") {
        return readLegacyLog(log.message, log.timestamp);
      }
      return (
        parseStoredLog(log) ??
        readLegacyLog(log, (await run.startedAt)?.toISOString())
      );
    },
  );
}
