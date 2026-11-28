"use server";

import { start } from "workflow/api";
import { makeThemDanceWorkflow } from "./workflow";

export async function startWorkflowAction(image: File) {
  const run = await start(makeThemDanceWorkflow, [image]);
  return run.runId;
}
