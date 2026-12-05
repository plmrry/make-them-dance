import { BlobNotFoundError, del } from "@vercel/blob";
import { Drive, DriveAPIError, Sandbox } from "@vercel/sandbox";
import { FatalError, getWritable, RetryableError } from "workflow";
import { getRun } from "workflow/api";
import { getWorld } from "workflow/runtime";
import type { WorkflowLog, WorkflowLogCategory } from "../workflow";
import { isPrivateBlobUrl } from "../dance-media-url";
import { deleteGeneratedBlobs } from "../delete-generated-blobs";
import { getPrivateBlobOptions } from "../private-blob";
import { danceSandbox, getRunImageDirectory } from "../workflow";

export async function deleteDataWorkflow(runId: string) {
  "use workflow";

  try {
    await writeDeleteDataLog("Sandbox", "Deleting sandbox images.");
    await deleteSandboxImages(runId);
    await writeDeleteDataLog("Step", "Deleting the uploaded image.");
    const privateUpload = await deleteUploadedImage(runId);
    if (privateUpload) {
      await writeDeleteDataLog("Step", "Deleting private frames and outputs.");
      await deletePrivateGeneratedFiles(runId);
    }
    await writeDeleteDataLog(
      "Step",
      "Removing the GIF from the public gallery.",
    );
    await deletePublicGalleryGif(runId);
    await writeDeleteDataLog("Workflow", "Deleting workflow data.");
    await deleteWorkflowData(runId);
    await writeDeleteDataLog("Workflow", "Your data has been deleted.");
  } catch (error) {
    await writeDeleteDataLog(
      "Workflow",
      "Could not finish deleting this run’s data. Please try again.",
    );
    throw error;
  } finally {
    await closeDeleteDataLogs();
  }
}
export type deleteDataWorkflow = typeof deleteDataWorkflow;

async function deleteSandboxImages(runId: string) {
  "use step";

  const drive = await Drive.get({ name: danceSandbox.driveName }).catch(
    (error: unknown) => {
      if (error instanceof DriveAPIError && error.response.status === 404)
        return;
      throw error;
    },
  );
  if (!drive) return;

  const sandbox = await Sandbox.getOrCreate({
    image: danceSandbox.image,
    mounts: { [danceSandbox.mountPath]: drive },
    name: danceSandbox.name,
    persistent: true,
    region: drive.region,
    resources: danceSandbox.resources,
    resume: true,
  });
  await sandbox.fs.rm(getRunImageDirectory(runId), {
    force: true,
    recursive: true,
  });
}

async function deleteUploadedImage(runId: string) {
  "use step";

  const world = await getWorld();
  const run = await world.runs.get(runId, { resolveData: "none" });
  const imageUrl = run.attributes?.imageUrl;
  if (typeof imageUrl !== "string") return;

  const privateUpload = isPrivateBlobUrl(imageUrl);
  const image = URL.parse(imageUrl);
  if (
    image?.protocol !== "https:" ||
    (!privateUpload &&
      !image.hostname.endsWith(".public.blob.vercel-storage.com"))
  )
    throw new FatalError("The uploaded image does not have a valid Blob URL.");

  try {
    await del(
      image.href,
      privateUpload ? await getPrivateBlobOptions() : undefined,
    );
  } catch (error) {
    if (!(error instanceof BlobNotFoundError)) throw error;
  }
  return privateUpload;
}

async function deletePrivateGeneratedFiles(runId: string) {
  "use step";
  await deleteGeneratedBlobs(runId, true);
}

async function deletePublicGalleryGif(runId: string) {
  "use step";

  await del(`public-gallery/${runId}.gif`);
}

async function deleteWorkflowData(runId: string) {
  "use step";

  const result = await getRun(runId).delete();
  switch (result.outcome) {
    case "already_deleted":
    case "deleted":
      return;
    case "failed":
      throw new RetryableError("Could not delete workflow data.");
    case "not_created":
    case "not_found":
      throw new FatalError("Workflow run not found.");
    case "skipped":
      throw new FatalError(
        "Wait for the workflow to finish before deleting its data.",
      );
  }
}

async function writeDeleteDataLog(
  category: WorkflowLogCategory,
  message: string,
) {
  "use step";

  const writer = getWritable<WorkflowLog>({
    namespace: "delete-data",
  }).getWriter();
  try {
    await writer.write([new Date().toISOString(), category, message]);
  } finally {
    writer.releaseLock();
  }
}

async function closeDeleteDataLogs() {
  "use step";

  await getWritable<WorkflowLog>({ namespace: "delete-data" }).close();
}
