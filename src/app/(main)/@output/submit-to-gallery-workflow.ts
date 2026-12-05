import { copy } from "@vercel/blob";
import {
  createHook,
  FatalError,
  getWorkflowMetadata,
  getWritable,
} from "workflow";
import { start } from "workflow/api";
import { getWorld } from "workflow/runtime";
import type { WorkflowLog } from "../workflow";
import { getRunGifUrl } from "../get-run-gif-url";
import { deleteDataWorkflow } from "./delete-data-workflow";

export function getSubmitToGalleryHookToken(submissionKey: string) {
  return `submit-to-gallery-${submissionKey}`;
}
export type getSubmitToGalleryHookToken = typeof getSubmitToGalleryHookToken;

export async function submitToGalleryWorkflow(
  submissionKey: string,
  gifUrl?: string,
) {
  "use workflow";

  const hook = createHook<{ approved: boolean }>({
    token: getSubmitToGalleryHookToken(submissionKey),
  });
  try {
    await writeSubmissionLog();
  } finally {
    await closeSubmissionLogs();
  }
  const decision = await hook;
  if (decision?.approved === true) return copyGifToPublicGallery(gifUrl);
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

async function copyGifToPublicGallery(gifUrl?: string) {
  "use step";

  const sourceRunId = await getSubmissionSourceRunId();
  const sourceGif = gifUrl ?? (await getRunGifUrl(sourceRunId));
  if (!sourceGif)
    throw new FatalError("The submitted dance GIF is unavailable.");

  const blob = await copy(sourceGif, `public-gallery/${sourceRunId}.gif`, {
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
