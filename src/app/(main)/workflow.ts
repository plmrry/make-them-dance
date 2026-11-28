import { WorkflowAgent } from "@ai-sdk/workflow";
import { get, put } from "@vercel/blob";
import { Drive, Sandbox } from "@vercel/sandbox";
import { format } from "d3";
import { FatalError, getWorkflowMetadata, getWritable } from "workflow";
import { planDance } from "./dance-moves";
import debug from "./debug";

const formatImageNumber = format("d");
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
export type WorkflowLogCategory = "Agent" | "Sandbox" | "Step" | "Workflow";
export type WorkflowLog = [
  timestamp: string,
  category: WorkflowLogCategory,
  message: string,
];
type DanceImage = { data: Uint8Array; mediaType: string };
type OutputFormat = "gif" | "mp4" | "webm";
const outputLabels: Record<OutputFormat, string> = {
  gif: "GIF",
  mp4: "MP4",
  webm: "WebM",
};

export async function makeThemDanceWorkflow(imageUrl: string) {
  "use workflow";
  let outputs: Record<OutputFormat, string>;
  try {
    await logStep(
      "Workflow",
      "Started.",
      getWorkflowMetadata().workflowStartedAt,
    );
    await writeOriginalImageStep(imageUrl);
    const moves = planDance();
    const image = await fetchImageStep(imageUrl);
    const frameUrls: string[] = [];
    for (const [index, move] of moves.entries()) {
      frameUrls.push(await runAgentStep(image, move, index + 1));
    }
    const sandbox = await prepareSandboxStep();
    const framePaths = await writeImagesToDriveStep(sandbox, image, frameUrls);
    const gif = await renderOutputStep(sandbox, framePaths, "gif");
    const mp4 = await renderOutputStep(sandbox, framePaths, "mp4");
    const webm = await renderOutputStep(sandbox, framePaths, "webm");
    await logStep("Workflow", "Complete.");
    outputs = { gif, mp4, webm };
  } catch (error) {
    await closeLogStep().catch(() => {});
    throw error;
  }
  await closeLogStep();
  return outputs;
}

async function logStep(
  category: WorkflowLogCategory,
  message: string,
  timestamp?: Date,
) {
  "use step";
  return withStepErrorLogging(category, "Writing workflow log", () =>
    writeWorkflowLog(category, message, timestamp),
  );
}

async function writeOriginalImageStep(imageUrl: string) {
  "use step";
  return withStepErrorLogging("Step", "Writing original image", async () => {
    const writer = getWritable<string>({
      namespace: "original-image",
    }).getWriter();
    try {
      await writer.write(imageUrl);
    } finally {
      writer.releaseLock();
    }
  });
}

async function fetchImageStep(imageUrl: string) {
  "use step";
  return withStepErrorLogging("Step", "Downloading image", async () => {
    await writeWorkflowLog("Step", "Downloading image.");
    return fetchImage(imageUrl);
  });
}

async function fetchImage(imageUrl: string): Promise<DanceImage> {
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
  image: DanceImage,
  move: string,
  frameNumber: number,
) {
  "use step";
  const imageNumber = formatImageNumber(frameNumber);
  return withStepErrorLogging(
    "Step",
    `Creating image ${imageNumber}`,
    async () => {
      const writer = getWritable<string>({
        namespace: "logs",
      }).getWriter();

      try {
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
            return writeLog(
              writer,
              "Agent",
              `Finished work on image ${imageNumber}.`,
            );
          },
          onStart() {
            return writeLog(
              writer,
              "Agent",
              `Started work on image ${imageNumber}.`,
            );
          },
          onStepEnd() {
            return writeLog(writer, "Agent", `Created image ${imageNumber}.`);
          },
          onStepStart() {
            return writeLog(
              writer,
              "Agent",
              `Started creating image ${imageNumber}.`,
            );
          },
          onToolExecutionEnd({ durationMs, success, toolCall }) {
            return writeLog(
              writer,
              "Agent",
              `Tool ${toolCall.toolName} finished for image ${imageNumber} (success: ${success}, duration: ${durationMs} ms).`,
            );
          },
          onToolExecutionStart({ toolCall }) {
            return writeLog(
              writer,
              "Agent",
              `Calling tool ${toolCall.toolName} for image ${imageNumber}.`,
            );
          },
        });
        const frame = result.files.find((file) =>
          file.mediaType.startsWith("image/"),
        );
        if (!frame) {
          throw new Error(`No image returned for dance frame ${frameNumber}.`);
        }

        const { workflowRunId } = getWorkflowMetadata();
        await writeLog(writer, "Step", `Uploading image ${imageNumber}.`);
        const blob = await put(
          `dance-frames/${workflowRunId}/${frameNumber}`,
          Buffer.from(frame.uint8Array),
          {
            access: "public",
            allowOverwrite: true,
            contentType: frame.mediaType,
          },
        );
        await writeLog(writer, "Step", `Uploaded image ${imageNumber}.`);
        const frameWriter = getWritable<WorkflowLogEntry>({
          namespace: "frames",
        }).getWriter();
        try {
          debug(blob.url);
          await frameWriter.write({
            message: blob.url,
            timestamp: new Date().toISOString(),
          });
        } finally {
          frameWriter.releaseLock();
        }
        return blob.url;
      } finally {
        writer.releaseLock();
      }
    },
  );
}

async function prepareSandboxStep() {
  "use step";
  return withStepErrorLogging("Sandbox", "Preparing sandbox", async () => {
    await writeWorkflowLog("Sandbox", "Preparing.");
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
    await writeWorkflowLog("Sandbox", "Ready.");
    return sandbox;
  });
}

async function writeImagesToDriveStep(
  sandbox: Sandbox,
  originalImage: DanceImage,
  frameUrls: string[],
) {
  "use step";
  return withStepErrorLogging(
    "Sandbox",
    "Writing images to drive",
    async () => {
      const { workflowRunId } = getWorkflowMetadata();
      const directory = `/data/${workflowRunId}`;

      async function writeImage(name: string, image: DanceImage) {
        const extension = /^image\/([a-z0-9]+)(?:[+;]|$)/.exec(
          image.mediaType.toLowerCase(),
        )?.[1];
        const filename = extension ? `${name}.${extension}` : name;
        const path = `${directory}/${filename}`;
        await sandbox.fs.writeFile(path, image.data);
        return path;
      }

      await writeWorkflowLog("Sandbox", "Writing images to drive.");
      await sandbox.fs.mkdir(directory, { recursive: true });
      await writeImage("original", originalImage);
      const framePaths: string[] = [];
      for (const [index, frameUrl] of frameUrls.entries()) {
        const number = String(index + 1).padStart(2, "0");
        framePaths.push(
          await writeImage(`frame-${number}`, await fetchImage(frameUrl)),
        );
      }
      await writeWorkflowLog("Sandbox", "Images written to drive.");
      return framePaths;
    },
  );
}

async function renderOutputStep(
  sandbox: Sandbox,
  framePaths: string[],
  format: OutputFormat,
) {
  "use step";
  const logPrefix = `${outputLabels[format]}:`;
  return withStepErrorLogging(
    "Sandbox",
    `${logPrefix} Rendering output`,
    async () => {
      const frameCount = 16;
      const durationSeconds = 5;
      if (framePaths.length !== frameCount) {
        throw new Error(
          `Expected ${frameCount} dance frames, got ${framePaths.length}.`,
        );
      }

      const { workflowRunId } = getWorkflowMetadata();
      const filename = `dance.${format}`;
      const outputPath = `/data/${workflowRunId}/${filename}`;
      const frameRate = `${frameCount}/${durationSeconds}`;
      const frameDuration = `${durationSeconds}/${frameCount}`;
      const frameSize = 720;
      const normalizeFrame = [
        "trim=end_frame=1",
        "setpts=0",
        `scale=${frameSize}:${frameSize}:force_original_aspect_ratio=decrease`,
        `pad=${frameSize}:${frameSize}:(ow-iw)/2:(oh-ih)/2`,
        "setsar=1",
        "format=rgb24",
      ].join(",");
      const frameFilters = framePaths.map(
        (_, index) => `[${index}:v]${normalizeFrame}[frame${index}]`,
      );
      const frameInputs = framePaths
        .map((_, index) => `[frame${index}]`)
        .join("");
      const timeline = [
        ...frameFilters,
        `${frameInputs}concat=n=${frameCount},settb=${frameDuration},setpts=N`,
      ].join(";");
      const inputArgs = framePaths.flatMap((path) => ["-i", path]);
      const config = getFfmpegConfig(format, {
        durationSeconds,
        frameCount,
        frameRate,
        timeline,
      });

      await writeWorkflowLog("Sandbox", `${logPrefix} Encoding.`);
      const command = await sandbox.runCommand("ffmpeg", [
        "-loglevel",
        "error",
        "-nostdin",
        "-y",
        ...inputArgs,
        "-filter_complex_threads",
        "1",
        "-filter_complex",
        config.filters,
        "-an",
        ...config.args,
        outputPath,
      ]);
      if (command.exitCode !== 0) {
        throw new Error(
          `FFmpeg failed (exit ${command.exitCode}): ${(await command.stderr()).trim()}`,
        );
      }

      await writeWorkflowLog("Sandbox", `${logPrefix} Uploading.`);
      const data = await sandbox.fs.readFile(outputPath);
      const blob = await put(
        `dance-output/${workflowRunId}/${filename}`,
        data,
        {
          access: "public",
          allowOverwrite: true,
          contentType: config.contentType,
        },
      );

      const writer = getWritable<string>({ namespace: "output" }).getWriter();
      try {
        await writer.write(blob.url);
      } finally {
        writer.releaseLock();
      }
      await writeWorkflowLog("Sandbox", `${logPrefix} Uploaded.`);
      return blob.url;
    },
  );
}

function getFfmpegConfig(
  format: OutputFormat,
  options: {
    durationSeconds: number;
    frameCount: number;
    frameRate: string;
    timeline: string;
  },
) {
  const { durationSeconds, frameCount, frameRate, timeline } = options;
  const gifDuration = durationSeconds * 100;
  const gifFinalDelay =
    gifDuration - Math.round((gifDuration * (frameCount - 1)) / frameCount);
  const outputs = {
    gif: {
      args: ["-r", frameRate, "-final_delay", String(gifFinalDelay)],
      contentType: "image/gif",
      filters: `${timeline},split[gif][palette];[palette]palettegen[colors];[gif][colors]paletteuse`,
    },
    mp4: {
      args: [
        "-r",
        frameRate,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
      ],
      contentType: "video/mp4",
      filters: timeline,
    },
    webm: {
      args: [
        "-fps_mode",
        "passthrough",
        "-enc_time_base",
        "1/1000",
        "-c:v",
        "libvpx",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        "-b:v",
        "2M",
      ],
      contentType: "video/webm",
      filters: `${timeline},fps=${frameRate},settb=1/1000,setpts=floor(N*${durationSeconds * 1000}/${frameCount})`,
    },
  };

  return outputs[format];
}

async function writeLog(
  writer: WritableStreamDefaultWriter<string>,
  category: WorkflowLogCategory,
  message: string,
  timestamp = new Date(),
) {
  const log: WorkflowLog = [timestamp.toISOString(), category, message];
  const serialized = JSON.stringify(log);
  debug(serialized);
  await writer.write(serialized);
}

async function writeWorkflowLog(
  category: WorkflowLogCategory,
  message: string,
  timestamp?: Date,
) {
  const writer = getWritable<string>({ namespace: "logs" }).getWriter();
  try {
    await writeLog(writer, category, message, timestamp);
  } finally {
    writer.releaseLock();
  }
}

async function logStepFailure(
  category: WorkflowLogCategory,
  operation: string,
  error: unknown,
) {
  const reason =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Unknown error";
  const message = `${operation} failed: ${reason}`;

  try {
    await writeWorkflowLog(category, message);
  } catch (logError) {
    console.error(message, logError);
  }
  return new FatalError(message);
}

async function withStepErrorLogging<T>(
  category: WorkflowLogCategory,
  operation: string,
  run: () => Promise<T>,
) {
  try {
    return await run();
  } catch (error) {
    throw await logStepFailure(category, operation, error);
  }
}

async function closeLogStep() {
  "use step";
  let failure: FatalError | undefined;
  for (const namespace of ["frames", "original-image", "output", "logs"]) {
    try {
      await getWritable({ namespace }).close();
    } catch (error) {
      const fatal = await logStepFailure(
        "Workflow",
        `Closing ${namespace} stream`,
        error,
      );
      failure ??= fatal;
    }
  }
  if (failure) throw failure;
}
