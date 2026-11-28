"use server";

import { start } from "workflow/api";
import { makeThemDanceWorkflow } from "./workflow";

export async function startWorkflowAction(imageUrl: string) {
  const run = await start(makeThemDanceWorkflow, [imageUrl]);
  return run.runId;
}
