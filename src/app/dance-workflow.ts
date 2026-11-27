import { getWritable } from "workflow";
import type { DanceSpeed } from "./models";
import { renderDanceFrame } from "./dance-renderer";

export type DanceFrame = Awaited<ReturnType<typeof renderDanceFrame>> & {
  index: number;
};

export const DANCE_LOG_STREAM = "logs";

async function renderFrame(
  imageBase64: string,
  speed: DanceSpeed,
  pose: string,
  index: number,
  total: number,
) {
  "use step";

  const logs = getWritable<string>({ namespace: DANCE_LOG_STREAM }).getWriter();
  const writeLog = (line: string) =>
    logs.write(`[Frame ${index + 1}/${total}] ${line}`);
  try {
    await writeLog("Rendering frame");
    const frame = await renderDanceFrame(imageBase64, speed, pose, writeLog);
    const frames = getWritable<DanceFrame>().getWriter();
    try {
      await frames.write({ ...frame, index });
    } finally {
      frames.releaseLock();
    }
    await writeLog("Frame saved");
  } catch (error) {
    await writeLog(error instanceof Error ? error.message : String(error));
    throw error;
  } finally {
    logs.releaseLock();
  }
}

renderFrame.maxRetries = 0;

async function closeFrames() {
  "use step";

  await getWritable<DanceFrame>().close();
}

async function closeLogs() {
  "use step";

  await getWritable({ namespace: DANCE_LOG_STREAM }).close();
}

export async function danceWorkflow(
  imageBase64: string,
  speed: DanceSpeed,
  poses: string[],
) {
  "use workflow";

  try {
    for (const [index, pose] of poses.entries()) {
      await renderFrame(imageBase64, speed, pose, index, poses.length);
    }
    await closeFrames();
  } finally {
    await closeLogs();
  }
  return poses;
}
