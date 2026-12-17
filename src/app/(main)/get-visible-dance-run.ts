import { WorkflowRunNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import { hasAdminSession } from "#/app/@admin/admin/admin-session";
import { isPrivateBlobUrl } from "./dance-media-url";
import { getRunOwnerHash } from "./run-owner";
import { makeThemDanceWorkflow } from "./workflow";

export async function getVisibleDanceRun(runId: string, privateMedia = false) {
  if (!/^wrun_[a-zA-Z0-9_-]{1,123}$/.test(runId)) return;
  const world = await getWorld();
  const run = await world.runs
    .get(runId, { resolveData: "none" })
    .catch((error: unknown) => {
      if (!WorkflowRunNotFoundError.is(error)) throw error;
    });
  const { workflowId } = makeThemDanceWorkflow as {
    workflowId: string;
  } & typeof makeThemDanceWorkflow;
  if (!run || run.workflowName !== workflowId) return;
  if (privateMedia || isPrivateBlobUrl(run.attributes.imageUrl)) {
    if (run.expiredAt && run.expiredAt.getTime() <= Date.now()) return;
    const owner = await getRunOwnerHash();
    if (
      (!owner || owner !== run.attributes.ownerHash) &&
      !(await hasAdminSession())
    )
      return;
  }
  return run;
}
export type getVisibleDanceRun = typeof getVisibleDanceRun;
