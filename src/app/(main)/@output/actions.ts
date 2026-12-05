"use server";

import { start } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import { hasAdminSession } from "../@admin/admin-session";
import { isImageUploadPath } from "../@upload/image-upload-path";
import debug from "../debug";
import { getRunOwnerHash } from "../run-owner";
import { makeThemDanceWorkflow } from "../workflow";
import { deleteDataWorkflow } from "./delete-data-workflow";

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
