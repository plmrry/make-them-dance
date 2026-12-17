"use server";

import { start } from "workflow/api";
import { HookConflictError, WorkflowRunNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import { hasAdminSession } from "#/app/@admin/admin/admin-session";
import { isImageUploadPath } from "../@upload/image-upload-path";
import debug from "../debug";
import { getRunGifUrl } from "../get-run-gif-url";
import { getRunOwnerHash } from "../run-owner";
import { makeThemDanceWorkflow } from "../workflow";
import { deleteDataWorkflow } from "./delete-data-workflow";
import {
  getSubmitToGalleryHookToken,
  submitToGalleryWorkflow,
} from "./submit-to-gallery-workflow";

export async function deleteYourDataAction(
  runId?: string,
): Promise<{ message?: string; runId?: string }> {
  if (typeof runId !== "string" || !/^wrun_[a-zA-Z0-9_-]{1,123}$/.test(runId)) {
    return { message: "Invalid run ID." };
  }

  try {
    const world = await getWorld();
    const run = await world.runs.get(runId, { resolveData: "none" });
    const { workflowId } = makeThemDanceWorkflow as {
      workflowId: string;
    } & typeof makeThemDanceWorkflow;
    if (run.workflowName !== workflowId)
      return { message: "Workflow run not found." };

    const ownerHash = await getRunOwnerHash();
    const imageUrl = run.attributes?.imageUrl;
    const image = typeof imageUrl === "string" ? URL.parse(imageUrl) : null;
    if (
      (!ownerHash ||
        ownerHash !== run.attributes?.ownerHash ||
        (typeof imageUrl === "string" &&
          (!image ||
            !isImageUploadPath(image.pathname.slice(1), ownerHash)))) &&
      !(await hasAdminSession())
    ) {
      return {
        message:
          "Use the browser that uploaded the image, or unlock Admin to delete this run’s data.",
      };
    }
    if (run.status === "pending" || run.status === "running") {
      return {
        message: "Wait for the workflow to finish before deleting its data.",
      };
    }

    const deletion = await start(deleteDataWorkflow, [runId]);
    return { runId: deletion.runId };
  } catch (error) {
    if (WorkflowRunNotFoundError.is(error))
      return { message: "Workflow run not found." };
    debug("Could not start data deletion", runId, error);
    return {
      message: "Could not start deleting this run’s data. Please try again.",
    };
  }
}
export type deleteYourDataAction = typeof deleteYourDataAction;

export async function submitToGalleryAction(
  runId?: string,
): Promise<{ message?: string; runId?: string }> {
  if (typeof runId !== "string" || !/^wrun_[a-zA-Z0-9_-]{1,123}$/.test(runId))
    return { message: "Invalid run ID." };

  try {
    const world = await getWorld();
    const run = await world.runs.get(runId, { resolveData: "none" });
    const { workflowId } = makeThemDanceWorkflow as {
      workflowId: string;
    } & typeof makeThemDanceWorkflow;
    if (run.workflowName !== workflowId)
      return { message: "Workflow run not found." };

    const ownerHash = await getRunOwnerHash();
    if (
      (!ownerHash || ownerHash !== run.attributes?.ownerHash) &&
      !(await hasAdminSession())
    )
      return {
        message:
          "Use the browser that uploaded the image, or unlock Admin to submit it.",
      };

    if (run.status !== "completed")
      return { message: "Only completed dances can be submitted." };
    if (run.expiredAt && run.expiredAt.getTime() <= Date.now())
      return { message: "This run’s data is no longer available." };

    const gifUrl = await getRunGifUrl(runId);
    if (!gifUrl) return { message: "This dance has no GIF to submit." };

    const imageId = run.attributes?.imageId;
    const submissionKey = imageId || runId;
    const metadata = { ...(imageId && { imageId }), sourceRunId: runId };
    const submission = await start(
      submitToGalleryWorkflow,
      [submissionKey, gifUrl],
      {
        attributes: metadata,
        hook: {
          metadata,
          token: getSubmitToGalleryHookToken(submissionKey),
        },
      },
    );
    return { runId: submission.runId };
  } catch (error) {
    if (WorkflowRunNotFoundError.is(error))
      return { message: "Workflow run not found." };
    if (HookConflictError.is(error))
      return { message: "This image has already been submitted." };
    debug("Could not start gallery submission", runId, error);
    return { message: "Could not submit to the gallery. Please try again." };
  }
}
export type submitToGalleryAction = typeof submitToGalleryAction;
