"use server";

import { redirect } from "next/navigation";
import { getRun, start } from "workflow/api";
import { getWorld } from "workflow/runtime";
import { makeThemDanceWorkflow } from "./workflow";

export async function cancelWorkflowAction(runId?: string) {
  if (!runId) return;

  const world = await getWorld();
  const run = await world.runs.get(runId, { resolveData: "none" });

  const isPending = run.status === "pending";
  const isRunning = run.status === "running";

  if (!isPending && !isRunning) return;

  try {
    await getRun(runId).cancel({ cancelReason: "Image consent declined." });
  } catch {}

  redirect("/");
}
export type cancelWorkflowAction = typeof cancelWorkflowAction;

export async function startWorkflowAction(imageUrl: string) {
  const run = await start(makeThemDanceWorkflow, [imageUrl], {
    attributes: {
      imageUrl,
    },
  });
  const runId = run.runId;
  redirect(`/run/${runId}`);
}
export type startWorkflowAction = typeof startWorkflowAction;
