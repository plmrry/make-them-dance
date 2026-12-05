"use server";

import type { PutBlobResult } from "@vercel/blob";
import { redirect } from "next/navigation";
import { getHookByToken, getRun, resumeHook, start } from "workflow/api";
import { getWorld } from "workflow/runtime";
import { makeThemDanceWorkflow } from "./workflow";

export async function startWorkflowAction(putBlobResult: PutBlobResult) {
  const imageUrl = putBlobResult.url;
  const run = await start(makeThemDanceWorkflow, [imageUrl], {
    attributes: {
      imageUrl,
    },
    hook: {
      metadata: {
        imageUrl,
      },
      token: `dance-image-${imageUrl}`,
    },
  });
  const runId = run.runId;
  redirect(`/run/${runId}`);
}
export type startWorkflowAction = typeof startWorkflowAction;

export async function continueWorkflowAction(runId?: string) {
  if (!runId) return;

  const world = await getWorld();
  const run = await world.runs.get(runId, { resolveData: "none" });

  const status = run.status;

  const isPending = status === "pending";
  const isRunning = status === "running";

  if (!isPending && !isRunning) return;

  const imageUrl = run.attributes?.imageUrl;
  if (!imageUrl) return;

  try {
    const hook = await getHookByToken(`dance-image-${imageUrl}`);
    if (!hook) return;
    await resumeHook(hook, { continue: true });
  } catch {}
}

export async function cancelWorkflowAction(runId?: string) {
  if (!runId) return;

  const run = getRun(runId);

  const status = await run.status;

  const isPending = status === "pending";
  const isRunning = status === "running";

  if (!isPending && !isRunning) return;

  try {
    await run.cancel({ cancelReason: "Image consent declined." });
  } catch {}

  redirect("/");
}
export type cancelWorkflowAction = typeof cancelWorkflowAction;
