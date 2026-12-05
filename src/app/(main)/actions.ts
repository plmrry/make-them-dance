"use server";

import crypto from "node:crypto";
import type { PutBlobResult } from "@vercel/blob";
import { redirect } from "next/navigation";
import { getHookByToken, getRun, resumeHook, start } from "workflow/api";
import { getWorld } from "workflow/runtime";
import { getContinueHookToken } from "./continue-hook";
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
  redirect(`/image/${imageId}/run/${runId}`);
}
export type startWorkflowAction = typeof startWorkflowAction;

export async function continueWorkflowAction({
  imageId,
  runId,
}: {
  imageId?: string;
  runId?: string;
}) {
  if (!runId) return;
  if (!imageId) return;

  try {
    const hook = await getHookByToken(getContinueHookToken({ imageId }));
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

export async function getImageUrlFromRunIdAction(runId?: string) {
  if (!runId) return;

  const world = await getWorld();

  const run = await world.runs.get(runId, { resolveData: "none" });

  return run.attributes?.imageUrl;
}
export type getImageUrlFromRunIdAction = typeof getImageUrlFromRunIdAction;
