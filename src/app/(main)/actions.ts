"use server";

import crypto from "node:crypto";
import type { PutBlobResult } from "@vercel/blob";
import { del, list } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getHookByToken, getRun, resumeHook, start } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { hasAdminSession } from "./admin-session";
import { getContinueHookToken } from "./continue-hook";
import { debug } from "./debug";
import { getRunAttributes } from "./get-run-attributes";
import { makeThemDanceWorkflow } from "./workflow";

export async function startWorkflowAction(putBlobResult: PutBlobResult) {
  const imageUrl = putBlobResult.url;
  const imageId = crypto.hash("sha1", imageUrl);
  const run = await start(makeThemDanceWorkflow, [{ imageId, imageUrl }], {
    attributes: {
      imageId,
      imageUrl,
    },
    hook: {
      metadata: {
        imageId,
        imageUrl,
      },
      token: getContinueHookToken({ imageId }),
    },
  });
  const runId = run.runId;
  redirect(`/run/${runId}/consent`);
}
export type startWorkflowAction = typeof startWorkflowAction;

export async function continueWorkflowAction(runId?: string) {
  const attributes = await getRunAttributes({ runId });

  const imageId = attributes?.imageId;

  if (!imageId) throw new Error("Image ID not found.");

  const hook = await getHookByToken(getContinueHookToken({ imageId }));
  await resumeHook(hook, { continue: true });

  redirect(`/run/${runId}`);
}

export async function cancelWorkflowAction(runId?: string) {
  if (!runId) return;

  try {
    const run = getRun(runId);
    await run.cancel({ cancelReason: "Image consent declined." });
  } catch {}

  redirect("/");
}
export type cancelWorkflowAction = typeof cancelWorkflowAction;

export async function deleteRunDataAction(runId: string) {
  if (!(await hasAdminSession()))
    return "Unlock Admin to delete generated data.";
  if (typeof runId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(runId))
    return "Invalid run ID.";

  try {
    const run = getRun(runId);
    const { workflowId } = makeThemDanceWorkflow as {
      workflowId: string;
    } & typeof makeThemDanceWorkflow;
    if ((await run.workflowName) !== workflowId)
      return "Workflow run not found.";
    if (!["cancelled", "completed", "failed"].includes(await run.status))
      return "Wait for the run to finish before deleting its data.";

    const urls: string[] = [];
    for (const [directory, filename] of [
      ["dance-frames", /^\d+$/],
      ["dance-output", /^dance\.(gif|mp4|webm)$/],
    ] as const) {
      const prefix = `${directory}/${runId}/`;
      let cursor: string | undefined;
      do {
        const page = await list({ cursor, prefix });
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
export type deleteRunDataAction = typeof deleteRunDataAction;

export async function deleteWorkflowAction(runId: string) {
  if (!(await hasAdminSession())) return "Unlock Admin to delete this run.";

  try {
    const run = getRun(runId);
    const { workflowId } = makeThemDanceWorkflow as {
      workflowId: string;
    } & typeof makeThemDanceWorkflow;
    if ((await run.workflowName) !== workflowId)
      return "Workflow run not found.";

    const result = await run.delete();
    switch (result.outcome) {
      case "already_deleted":
      case "deleted":
      case "not_created":
        break;
      case "failed":
        debug("Workflow deletion failed", runId, result);
        return "Could not delete the workflow.";
      case "not_found":
        return "Workflow run not found.";
      case "skipped":
        return "Wait for this workflow to finish before deleting it.";
    }
  } catch (error) {
    if (WorkflowRunNotFoundError.is(error)) return "Workflow run not found.";
    debug("Workflow deletion failed", runId, error);
    return "Could not delete the workflow.";
  }

  revalidatePath("/");
  redirect("/", RedirectType.replace);
}
export type deleteWorkflowAction = typeof deleteWorkflowAction;
