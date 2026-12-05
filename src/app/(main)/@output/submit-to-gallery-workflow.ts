import { copy } from "@vercel/blob";
import {
  createHook,
  FatalError,
  getWorkflowMetadata,
  getWritable,
} from "workflow";
import { getRun, start } from "workflow/api";
import { getWorld } from "workflow/runtime";
import type { WorkflowLog } from "../workflow";
import { deleteDataWorkflow } from "./delete-data-workflow";

export function getSubmitToGalleryHookToken(imageId: string) {
  return `submit-to-gallery-${imageId}`;
}
export type getSubmitToGalleryHookToken = typeof getSubmitToGalleryHookToken;

export async function submitToGalleryWorkflow(imageId: string) {
  "use workflow";

  const hook = createHook<{ approved: boolean }>({
    token: getSubmitToGalleryHookToken(imageId),
  });
  try {
    await writeSubmissionLog();
  } finally {
    await closeSubmissionLogs();
  }
  const decision = await hook;
  if (decision?.approved === true) return copyGifToPublicGallery();
  if (decision?.approved === false) {
    const sourceRunId = await getSubmissionSourceRunId();
    const deletion = await start(deleteDataWorkflow, [sourceRunId]);
    await deletion.returnValue;
    return true;
  }
}
export type submitToGalleryWorkflow = typeof submitToGalleryWorkflow;

async function getSubmissionSourceRunId() {
  "use step";

  const { workflowRunId } = getWorkflowMetadata();
  const world = await getWorld();
  const submission = await world.runs.get(workflowRunId, {
    resolveData: "none",
  });
  const { sourceRunId } = submission.attributes;
  if (!sourceRunId) throw new FatalError("The submitted dance run is missing.");
  return sourceRunId;
}

async function copyGifToPublicGallery() {
  "use step";

  const sourceRunId = await getSubmissionSourceRunId();
  const result = await getRun(sourceRunId).returnValue;
  if (
    typeof result !== "object" ||
    result === null ||
    !("gif" in result) ||
    typeof result.gif !== "string"
  )
    throw new FatalError("The submitted dance GIF is unavailable.");

  const blob = await copy(result.gif, `public-gallery/${sourceRunId}.gif`, {
    access: "public",
    allowOverwrite: true,
    contentType: "image/gif",
  });
  return blob.url;
}

async function writeSubmissionLog() {
  "use step";

  const writer = getWritable<WorkflowLog>({
    namespace: "submit-to-gallery",
  }).getWriter();
  try {
    await writer.write([
      new Date().toISOString(),
      "Workflow",
      "Submitted to the gallery for review.",
    ]);
  } finally {
    writer.releaseLock();
  }
}

async function closeSubmissionLogs() {
  "use step";

  await getWritable<WorkflowLog>({ namespace: "submit-to-gallery" }).close();
}
