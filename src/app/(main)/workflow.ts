import { WorkflowAgent } from "@ai-sdk/workflow";
import { get, put } from "@vercel/blob";
import { Drive, Sandbox } from "@vercel/sandbox";
import { getWorkflowMetadata, getWritable } from "workflow";
import { planDance } from "./dance-moves";
import debug from "./debug";

const agent = new WorkflowAgent({
  instructions: `
You are taking the image of a person and turning it into that person doing a single dance move, as an image.
Keep the entire dancer in view, with room around their head, hands, and feet.
Preserve the dancer's appearance, camera angle, background, and lighting. Extend the scene if the photo is tightly cropped.
Return one edited image.
`,
  model: "google/gemini-3.1-flash-lite-image",
  providerOptions: {
    google: { responseModalities: ["TEXT", "IMAGE"] },
  },
  reasoning: "low",
});

export type WorkflowLogEntry = { message: string; timestamp: string };

export async function makeThemDanceWorkflow(imageUrl: string) {
  "use workflow";
  try {
    await logStep(
      "Workflow: Started.",
      getWorkflowMetadata().workflowStartedAt,
    );
    await writeOriginalImageStep(imageUrl);
    const moves = planDance();
    const image = await fetchImageStep(imageUrl);
    for (const [index, move] of moves.entries()) {
      await runAgentStep(image, move, index + 1);
    }
    await prepareSandboxStep();
    await logStep("Workflow: Complete.");
  } finally {
    await closeLogStep();
  }
}

async function logStep(message: string, timestamp?: Date) {
  "use step";
  const writer = getWritable<WorkflowLogEntry>({
    namespace: "logs",
  }).getWriter();
  try {
    await writeLog(writer, message, timestamp);
  } finally {
    writer.releaseLock();
  }
}

async function writeOriginalImageStep(imageUrl: string) {
  "use step";
  const writer = getWritable<string>({
    namespace: "original-image",
  }).getWriter();
  try {
    await writer.write(imageUrl);
  } finally {
    writer.releaseLock();
  }
}

async function fetchImageStep(imageUrl: string) {
  "use step";
  const writer = getWritable<WorkflowLogEntry>({
    namespace: "logs",
  }).getWriter();
  try {
    await writeLog(writer, "Step: Downloading image.");
  } finally {
    writer.releaseLock();
  }

  const result = await get(imageUrl, { access: "public" });
  if (result?.statusCode !== 200) {
    throw new Error("Could not read the image from Blob.");
  }

  return {
    data: new Uint8Array(await new Response(result.stream).arrayBuffer()),
    mediaType: result.blob.contentType,
  };
}

async function runAgentStep(
  image: { data: Uint8Array; mediaType: string },
  move: string,
  frameNumber: number,
) {
  "use step";
  const imageLabel = `Image ${frameNumber}:`;
  const writer = getWritable<WorkflowLogEntry>({
    namespace: "logs",
  }).getWriter();

  try {
    await writeLog(writer, `${imageLabel} Step: Starting agent.`);
    const result = await agent.generate({
      messages: [
        {
          content: [
            {
              text: `Edit the photo to show this dance move: ${move}.`,
              type: "text",
            },
            { data: image.data, mediaType: image.mediaType, type: "file" },
          ],
          role: "user",
        },
      ],
      onEnd() {
        return writeLog(writer, `${imageLabel} Agent: Completed.`);
      },
      onStart() {
        return writeLog(writer, `${imageLabel} Agent: Started.`);
      },
      onStepEnd() {
        return writeLog(writer, `${imageLabel} Agent: Step complete.`);
      },
      onStepStart() {
        return writeLog(writer, `${imageLabel} Agent: Starting step.`);
      },
      onToolExecutionEnd({ durationMs, success, toolCall }) {
        return writeLog(
          writer,
          `${imageLabel} Agent: Tool finished: ${toolCall.toolName} (success: ${success}, duration: ${durationMs} ms)`,
        );
      },
      onToolExecutionStart({ toolCall }) {
        return writeLog(
          writer,
          `${imageLabel} Agent: Calling tool: ${toolCall.toolName}`,
        );
      },
    });
    await writeLog(writer, `${imageLabel} Step: Agent complete.`);
    const frame = result.files.find((file) =>
      file.mediaType.startsWith("image/"),
    );
    if (!frame) {
      throw new Error(`No image returned for dance frame ${frameNumber}.`);
    }

    const { workflowRunId } = getWorkflowMetadata();
    await writeLog(writer, `${imageLabel} Step: Uploading image.`);
    const blob = await put(
      `dance-frames/${workflowRunId}/${frameNumber}`,
      Buffer.from(frame.uint8Array),
      {
        access: "public",
        allowOverwrite: true,
        contentType: frame.mediaType,
      },
    );
    await writeLog(writer, `${imageLabel} Step: Uploaded image.`);
    const frameWriter = getWritable<WorkflowLogEntry>({
      namespace: "frames",
    }).getWriter();
    try {
      await writeLog(frameWriter, blob.url);
    } finally {
      frameWriter.releaseLock();
    }
  } finally {
    writer.releaseLock();
  }
}

async function prepareSandboxStep() {
  "use step";
  await logStep("Step: Preparing sandbox.");
  const drive = await Drive.getOrCreate({ name: "make-them-dance-drive" });
  let ffmpegReady = false;

  async function ensureFfmpeg(sandbox: Sandbox) {
    const result = await sandbox.runCommand({
      args: [
        "/var/lib/apt/make-them-dance-ffmpeg.lock",
        "sh",
        "-c",
        "ffmpeg -version >/dev/null 2>&1 || { apt-get update && apt-get install -y ffmpeg && ffmpeg -version; }",
      ],
      cmd: "flock",
      sudo: true,
    });
    if (result.exitCode !== 0) {
      throw new Error(
        `FFmpeg setup failed (exit ${result.exitCode}): ${(await result.stderr()).trim()}`,
      );
    }
    ffmpegReady = true;
  }

  const sandbox = await Sandbox.getOrCreate({
    image: "vercel/sandbox/node:26",
    mounts: { "/data": drive },
    name: "make-them-dance-sandbox",
    onCreate: ensureFfmpeg,
    onResume: ensureFfmpeg,
    persistent: true,
    region: drive.region,
    resume: true,
  });
  if (!ffmpegReady) await ensureFfmpeg(sandbox);
  await logStep("Step: Sandbox ready.");
}

async function writeLog(
  writer: WritableStreamDefaultWriter<WorkflowLogEntry>,
  message: string,
  timestamp = new Date(),
) {
  debug(message);
  await writer.write({ message, timestamp: timestamp.toISOString() });
}

async function closeLogStep() {
  "use step";
  await Promise.all([
    getWritable<WorkflowLogEntry>({ namespace: "logs" }).close(),
    getWritable<WorkflowLogEntry>({ namespace: "frames" }).close(),
    getWritable<string>({ namespace: "original-image" }).close(),
  ]);
}
