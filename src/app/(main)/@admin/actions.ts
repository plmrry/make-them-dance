"use server";

import { del, list } from "@vercel/blob";
import { refresh, revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getHookByToken, getRun, resumeHook } from "workflow/api";
import { HookNotFoundError, WorkflowRunNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import {
  getSubmitToGalleryHookToken,
  submitToGalleryWorkflow,
} from "../@output/submit-to-gallery-workflow";
import { debug } from "../debug";
import { makeThemDanceWorkflow } from "../workflow";
import { hasAdminSession } from "./admin-session";

export async function approveGallerySubmissionAction(sourceRunId: string) {
  return reviewGallerySubmission(sourceRunId, true);
}
export type approveGallerySubmissionAction =
  typeof approveGallerySubmissionAction;

export async function rejectGallerySubmissionAction(sourceRunId: string) {
  return reviewGallerySubmission(sourceRunId, false);
}
export type rejectGallerySubmissionAction =
  typeof rejectGallerySubmissionAction;

async function reviewGallerySubmission(sourceRunId: string, approved: boolean) {
  const decision = approved ? "approve" : "reject";
  if (!(await hasAdminSession()))
    return `Unlock Admin to ${decision} submissions.`;
  if (
    typeof sourceRunId !== "string" ||
    !/^wrun_[a-zA-Z0-9_-]{1,123}$/.test(sourceRunId)
  )
    return "Invalid run ID.";

  try {
    const world = await getWorld();
    const source = await world.runs.get(sourceRunId, { resolveData: "none" });
    const { workflowId: danceWorkflowId } = makeThemDanceWorkflow as {
      workflowId: string;
    } & typeof makeThemDanceWorkflow;
    if (
      source.workflowName !== danceWorkflowId ||
      source.status !== "completed"
    )
      return "Completed dance run not found.";
    if (source.expiredAt && source.expiredAt.getTime() <= Date.now())
      return "This run’s data is no longer available.";

    const { imageId } = source.attributes;
    if (!imageId) return "Image ID not found.";

    const hook = await getHookByToken(getSubmitToGalleryHookToken(imageId));
    const submission = await world.runs.get(hook.runId, {
      resolveData: "none",
    });
    const { workflowId: submissionWorkflowId } = submitToGalleryWorkflow as {
      workflowId: string;
    } & typeof submitToGalleryWorkflow;
    if (
      submission.workflowName !== submissionWorkflowId ||
      submission.attributes.sourceRunId !== sourceRunId ||
      submission.attributes.imageId !== imageId ||
      (submission.status !== "pending" && submission.status !== "running")
    )
      return "Pending gallery submission not found.";

    const { data: events } = await world.events.listByCorrelationId({
      correlationId: hook.hookId,
      resolveData: "none",
      runId: submission.runId,
    });
    if (!events.some((event) => event.eventType === "hook_received"))
      await resumeHook(hook, { approved });

    const result = await getRun(submission.runId).returnValue;
    if (approved && (typeof result !== "string" || !result))
      return "The submission finished without publishing a GIF.";
    if (!approved && result !== true)
      return "The submission finished without deleting the dance.";
  } catch (error) {
    if (HookNotFoundError.is(error) || WorkflowRunNotFoundError.is(error))
      return "Pending gallery submission not found.";
    debug(`Could not ${decision} gallery submission`, sourceRunId, error);
    return `Could not ${decision} the submission. Please try again.`;
  }

  refresh();
  return "";
}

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
