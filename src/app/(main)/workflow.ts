import { WorkflowAgent } from "@ai-sdk/workflow";
import { BlobNotFoundError, get, head, put } from "@vercel/blob";
import { Drive, Sandbox } from "@vercel/sandbox";
import { format, merge, randomLcg, shuffler } from "d3";
import {
  FatalError,
  getStepMetadata,
  getWorkflowMetadata,
  getWritable,
} from "workflow";
import { continueHook, getContinueHookToken } from "./continue-hook";
import { isPrivateBlobUrl } from "./dance-media-url";
import debug from "./debug";
import { getPrivateBlobOptions } from "./private-blob";

const formatImageNumber = format("d");
export const danceSandbox = {
  driveName: "make-them-dance-drive",
  image: "vercel/sandbox/node:26",
  mountPath: "/data",
  name: "make-them-dance-sandbox",
  resources: { vcpus: 8 },
} as const;

export function getRunImageDirectory(runId: string) {
  return `${danceSandbox.mountPath}/${runId}`;
}
export type getRunImageDirectory = typeof getRunImageDirectory;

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

export type WorkflowFrame = {
  frameNumber: number;
  message: string;
  timestamp: string;
};
export type WorkflowLogCategory = "Agent" | "Sandbox" | "Step" | "Workflow";
export type WorkflowLog = [
  timestamp: string,
  category: WorkflowLogCategory,
  message: string,
];
export type WorkflowOutput =
  | { type: "file"; url: string }
  | { type: "rendering" };
type DanceImage = { data: Uint8Array; mediaType: string };
const outputFormats = ["gif", "mp4", "webm"] as const;
type OutputFormat = (typeof outputFormats)[number];
type RecordResults<Id extends number | string> = {
  failures: { error: string; id: Id }[];
  successes: { id: Id; value: string }[];
};
type DanceResult = {
  frames: RecordResults<number>;
  outputs: RecordResults<OutputFormat>;
} & Partial<Record<OutputFormat, string>>;
const outputLabels: Record<OutputFormat, string> = {
  gif: "GIF",
  mp4: "MP4",
  webm: "WebM",
};

export async function makeThemDanceWorkflow({
  imageId,
  imageUrl,
}: {
  imageId: string;
  imageUrl: string;
}) {
  "use workflow";
  try {
    await logStep(
      "Workflow",
      "Started.",
      getWorkflowMetadata().workflowStartedAt,
    );
    {
      await logStep("Workflow", `Creating hook.`);

      using hook = continueHook.create({
        token: getContinueHookToken({ imageId }),
      });

      await logStep("Workflow", `Waiting for hook.`);

      await hook;

      await logStep("Workflow", `Hook resolved.`);
    }
    const frameRecords = planDance().map((move, index) => ({
      id: index + 1,
      move,
    }));
    const frames = await settleRecords(frameRecords, ({ id, move }) =>
      runAgentStep(imageUrl, move, id),
    );

    const frameUrls = frames.successes.map(({ value }) => value);
    let outputs: DanceResult["outputs"] = { failures: [], successes: [] };
    if (frameUrls.length > 0) {
      await startOutputStep();
      const sandbox = await prepareSandboxStep();
      const framePaths = await writeImagesToDriveStep(
        sandbox,
        imageUrl,
        frameUrls,
      );
      outputs = await settleRecords(
        outputFormats.map((id) => ({ id })),
        ({ id }) => renderOutputStep(sandbox, framePaths, id),
      );
    } else {
      await logStep(
        "Workflow",
        "Skipped rendering because no frames were generated.",
      );
    }

    const outputUrls: Partial<Record<OutputFormat, string>> = {};
    for (const { id, value } of outputs.successes) outputUrls[id] = value;
    const failureCount = frames.failures.length + outputs.failures.length;
    await logStep(
      "Workflow",
      failureCount > 0
        ? `Completed with ${failureCount} failed ${failureCount === 1 ? "record" : "records"}.`
        : "Complete.",
    );
    return { ...outputUrls, frames, imageId, imageUrl, outputs };
  } catch (error) {
    await closeLogStep().catch(() => {});
    throw error;
  } finally {
    await closeLogStep();
  }
}

const moves = {
  disco: [
    "dip on the left foot, right hand at the hip",
    "rise and point the right hand diagonally up",
    "dip on the right foot, left hand at the hip",
    "rise and point the left hand diagonally up",
  ],
  hiphop: [
    "bounce low on the left foot",
    "step right and swing the elbows across the chest",
    "bounce low on the right foot",
    "step left and swing the elbows back",
  ],
  house: [
    "sink the chest and bend both knees",
    "roll the chest up while stepping left",
    "cross the right foot behind and reach forward",
    "uncross with a light hop and open both arms",
  ],
  robot: [
    "bend both elbows into right angles",
    "extend the right forearm sideways",
    "snap the forearm back and tilt the shoulders",
    "extend the left forearm sideways",
  ],
  shuffle: [
    "swivel both heels out with bent knees",
    "slide the left foot back as the right knee lifts",
    "switch feet and pump the opposite elbow",
    "tap the toe forward and open the shoulders",
  ],
  silly: [
    "lift the right knee and swing the left elbow",
    "land in a springy crouch",
    "lift the left knee and swing the right elbow",
    "land and wind up for the first beat",
  ],
  spin: [
    "pivot on one foot to face right in profile, arms rounding inward",
    "continue the spin until the back faces the camera",
    "keep rotating in the same direction to face left in profile",
    "complete the full turn facing front and open both arms to stop",
  ],
  splits: [
    "step into a wide stance and bend the knees",
    "slide both heels outward, lowering the hips with hands braced on the floor",
    "hold a full side split with both legs straight to either side and torso upright",
    "press the hands down and draw both feet inward to a low crouch",
  ],
  swing: [
    "rock back on one heel with arms low",
    "rebound onto the front foot with elbows wide",
    "kick left across the body",
    "draw the foot in and sweep both hands right",
  ],
  twirl: [
    "wind both arms across the waist",
    "pivot a quarter turn and lift one arm",
    "unwind to face front with arms outstretched",
    "settle into a side lunge and lower the arms",
  ],
} as const;

function planDance() {
  const categories = Object.keys(moves) as (keyof typeof moves)[];
  const shuffled = shuffler(randomLcg())(categories);
  return merge<string>(shuffled.slice(0, 4).map((category) => moves[category]));
}

async function settleRecords<Record extends { id: number | string }>(
  records: readonly Record[],
  processRecord: (record: Record) => Promise<string>,
): Promise<RecordResults<Record["id"]>> {
  const results: RecordResults<Record["id"]> = { failures: [], successes: [] };
  const outcomes = await Promise.allSettled(records.map(processRecord));
  for (const [index, outcome] of outcomes.entries()) {
    const { id } = records[index];
    if (outcome.status === "fulfilled") {
      results.successes.push({ id, value: outcome.value });
    } else {
      results.failures.push({ error: getErrorMessage(outcome.reason), id });
    }
  }
  return results;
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

async function fetchImage(imageUrl: string): Promise<DanceImage> {
  const result = await get(
    imageUrl,
    isPrivateBlobUrl(imageUrl)
      ? await getPrivateBlobOptions()
      : { access: "public" },
  );
  if (result?.statusCode !== 200) {
    throw new Error("Could not read the image from Blob.");
  }

  return {
    data: new Uint8Array(await new Response(result.stream).arrayBuffer()),
    mediaType: result.blob.contentType,
  };
}

async function findArtifactUrl(pathname: string) {
  try {
    return (await head(pathname, await getPrivateBlobOptions())).url;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return undefined;
    throw error;
  }
}

async function saveArtifact(
  pathname: string,
  data: Buffer,
  contentType: string,
) {
  try {
    return (
      await put(pathname, data, {
        ...(await getPrivateBlobOptions()),
        contentType,
      })
    ).url;
  } catch (error) {
    const existingUrl = await findArtifactUrl(pathname).catch(() => undefined);
    if (existingUrl) return existingUrl;
    throw error;
  }
}

async function runAgentStep(
  imageUrl: string,
  move: string,
  frameNumber: number,
) {
  "use step";
  const imageNumber = formatImageNumber(frameNumber);
  return withStepErrorLogging(
    "Step",
    `Creating image ${imageNumber}`,
    async () => {
      const { workflowRunId } = getWorkflowMetadata();
      const pathname = `dance-frames/${workflowRunId}/${frameNumber}`;
      let url = await findArtifactUrl(pathname);
      const writer = getWritable<string>({
        namespace: "logs",
      }).getWriter();

      try {
        if (!url) {
          const image = await fetchImage(imageUrl);
          const result = await agent.generate({
            messages: [
              {
                content: [
                  {
                    text: `Edit the photo to show this dance move: ${move}.`,
                    type: "text",
                  },
                  {
                    data: image.data,
                    mediaType: image.mediaType,
                    type: "file",
                  },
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
            throw new Error(
              `No image returned for dance frame ${frameNumber}.`,
            );
          }

          await writeLog(writer, "Step", `Uploading image ${imageNumber}.`);
          url = await saveArtifact(
            pathname,
            Buffer.from(frame.uint8Array),
            frame.mediaType,
          );
          await writeLog(writer, "Step", `Uploaded image ${imageNumber}.`);
        }
        const frameWriter = getWritable<WorkflowFrame>({
          namespace: "frames",
        }).getWriter();
        try {
          debug(url);
          await frameWriter.write({
            frameNumber,
            message: url,
            timestamp: new Date().toISOString(),
          });
        } finally {
          frameWriter.releaseLock();
        }
        return url;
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
    const drive = await Drive.getOrCreate({ name: danceSandbox.driveName });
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
      image: danceSandbox.image,
      mounts: { [danceSandbox.mountPath]: drive },
      name: danceSandbox.name,
      onCreate: ensureFfmpeg,
      onResume: ensureFfmpeg,
      persistent: true,
      region: drive.region,
      resources: danceSandbox.resources,
      resume: true,
    });
    if (!ffmpegReady) await ensureFfmpeg(sandbox);
    await writeWorkflowLog("Sandbox", "Ready.");
    return sandbox;
  });
}

async function writeImagesToDriveStep(
  sandbox: Sandbox,
  imageUrl: string,
  frameUrls: string[],
) {
  "use step";
  return withStepErrorLogging(
    "Sandbox",
    "Writing images to drive",
    async () => {
      const { workflowRunId } = getWorkflowMetadata();
      const directory = getRunImageDirectory(workflowRunId);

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
      await writeImage("original", await fetchImage(imageUrl));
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
      const durationSeconds = 5;
      const frameCount = framePaths.length;
      if (frameCount === 0) {
        throw new Error(
          "At least one dance frame is required to render an output.",
        );
      }

      const { workflowRunId } = getWorkflowMetadata();
      const filename = `dance.${format}`;
      const pathname = `dance-output/${workflowRunId}/${filename}`;
      let url = await findArtifactUrl(pathname);
      if (!url) {
        const { attempt, stepId } = getStepMetadata();
        const outputPath = `/tmp/${workflowRunId}-${stepId}-${attempt}.${format}`;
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

        try {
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

          const data = await sandbox.fs.readFile(outputPath);
          await sandbox.fs.writeFile(
            `${getRunImageDirectory(workflowRunId)}/${filename}`,
            data,
          );
          await writeWorkflowLog("Sandbox", `${logPrefix} Uploading.`);
          url = await saveArtifact(pathname, data, config.contentType);
        } finally {
          await sandbox.fs.rm(outputPath, { force: true }).catch(() => {});
        }
      }

      await writeOutput({ type: "file", url });
      await writeWorkflowLog("Sandbox", `${logPrefix} Uploaded.`);
      return url;
    },
  );
}

async function startOutputStep() {
  "use step";
  await writeOutput({ type: "rendering" });
}

async function writeOutput(message: WorkflowOutput) {
  const writer = getWritable<WorkflowOutput>({
    namespace: "output",
  }).getWriter();
  try {
    await writer.write(message);
  } finally {
    writer.releaseLock();
  }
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
        "-r",
        frameRate,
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
      filters: timeline,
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
  const message = `${operation} failed: ${getErrorMessage(error)}`;

  try {
    await writeWorkflowLog(category, message);
  } catch (logError) {
    console.error(message, logError);
  }
  return new FatalError(message);
}

function getErrorMessage(error: unknown) {
  if (typeof error === "string") return error;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Unknown error";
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
  for (const namespace of ["frames", "output", "logs"]) {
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
