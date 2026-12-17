import { io } from "next/cache";
import { HookNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import {
  getSubmitToGalleryHookToken,
  submitToGalleryWorkflow,
} from "../../(main)/@output/submit-to-gallery-workflow";

const { workflowId } = submitToGalleryWorkflow as {
  workflowId: string;
} & typeof submitToGalleryWorkflow;

export async function getPendingGallerySubmissionRunIds() {
  await io();
  const runIds = new Set<string>();

  try {
    const world = await getWorld();
    for (const status of ["pending", "running"] as const) {
      let cursor: string | undefined;

      do {
        const page = await world.runs.list({
          pagination: { cursor, limit: 100 },
          resolveData: "none",
          status,
          workflowName: workflowId,
        });

        const sourceRunIds = await Promise.all(
          page.data.map(async (run) => {
            const { imageId, sourceRunId } = run.attributes;
            if (!sourceRunId) return;

            const hook = await world.hooks
              .getByToken(getSubmitToGalleryHookToken(imageId || sourceRunId), {
                resolveData: "none",
              })
              .catch((error: unknown) => {
                if (!HookNotFoundError.is(error)) throw error;
              });
            if (hook?.runId !== run.runId) return;

            const { data: events } = await world.events.listByCorrelationId({
              correlationId: hook.hookId,
              resolveData: "none",
              runId: run.runId,
            });
            if (
              events.some(
                (event) =>
                  event.eventType === "hook_received" ||
                  event.eventType === "hook_disposed",
              )
            )
              return;

            return sourceRunId;
          }),
        );

        for (const sourceRunId of sourceRunIds) {
          if (sourceRunId) runIds.add(sourceRunId);
        }
        cursor = page.hasMore ? (page.cursor ?? undefined) : undefined;
      } while (cursor);
    }
  } catch (error) {
    console.error("Could not list pending gallery submissions", error);
  }

  return runIds;
}
export type getPendingGallerySubmissionRunIds =
  typeof getPendingGallerySubmissionRunIds;
