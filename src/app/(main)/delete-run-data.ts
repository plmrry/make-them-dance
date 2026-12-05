"use server";

import { del, list } from "@vercel/blob";
import { getRun } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { hasAdminSession } from "./admin-session";
import { makeThemDanceWorkflow } from "./workflow";

export async function deleteRunData(runId: string) {
  if (!(await hasAdminSession()))
    return "Unlock Admin to delete generated data.";
  if (typeof runId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(runId))
    return "Invalid run ID.";

  try {
    const run = getRun(runId);
    const { workflowId } =
      makeThemDanceWorkflow as typeof makeThemDanceWorkflow & {
        workflowId: string;
      };
    if ((await run.workflowName) !== workflowId)
      return "Workflow run not found.";
    if (!["completed", "failed", "cancelled"].includes(await run.status))
      return "Wait for the run to finish before deleting its data.";

    const urls: string[] = [];
    for (const [directory, filename] of [
      ["dance-frames", /^\d+$/],
      ["dance-output", /^dance\.(gif|mp4|webm)$/],
    ] as const) {
      const prefix = `${directory}/${runId}/`;
      let cursor: string | undefined;
      do {
        const page = await list({ prefix, cursor });
        for (const blob of page.blobs) {
          if (
            blob.pathname.startsWith(prefix) &&
            filename.test(blob.pathname.slice(prefix.length))
          )
            urls.push(blob.url);
        }
        cursor = page.cursor;
      } while (cursor);
    }
    if (!urls.length) return "No generated files remain for this run.";
    await del(urls);
    return "Generated files deleted. The original upload and run history were kept.";
  } catch (error) {
    if (WorkflowRunNotFoundError.is(error)) return "Workflow run not found.";
    return "Could not finish deleting this run’s data. Please try again.";
  }
}
export type deleteRunData = typeof deleteRunData;
