"use server";

import crypto from "node:crypto";
import type { PutBlobResult } from "@vercel/blob";
import { redirect } from "next/navigation";
import { getHookByToken, getRun, resumeHook, start } from "workflow/api";
import { getContinueHookToken } from "../continue-hook";
import { getRunOwnerHash } from "../run-owner";
import { makeThemDanceWorkflow } from "../workflow";
import { getRunAttributes } from "./get-run-attributes";

export async function startWorkflowAction(putBlobResult: PutBlobResult) {
  const imageUrl = putBlobResult.url;
  const imageId = crypto.hash("sha1", imageUrl);
  const ownerHash = await getRunOwnerHash({ create: true });
  if (!ownerHash) throw new Error("Could not initialize run ownership.");

  const run = await start(makeThemDanceWorkflow, [{ imageId, imageUrl }], {
    attributes: {
      imageId,
      imageUrl,
      ownerHash,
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
export type continueWorkflowAction = typeof continueWorkflowAction;

export async function cancelWorkflowAction(runId?: string) {
  if (!runId) return;

  try {
    const run = getRun(runId);
    await run.cancel({ cancelReason: "Image consent declined." });
  } catch {}

  redirect("/");
}
export type cancelWorkflowAction = typeof cancelWorkflowAction;
