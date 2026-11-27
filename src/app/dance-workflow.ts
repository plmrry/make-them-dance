import { getWritable } from "workflow";
import type { DanceSpeed } from "./models";
import { renderDanceFrame } from "./dance-renderer";

export type DanceFrame = Awaited<ReturnType<typeof renderDanceFrame>> & {
  index: number;
};

async function renderFrame(
  imageBase64: string,
  speed: DanceSpeed,
  pose: string,
  index: number,
) {
  "use step";

  const frame = await renderDanceFrame(imageBase64, speed, pose);
  const writer = getWritable<DanceFrame>().getWriter();
  try {
    await writer.write({ ...frame, index });
  } finally {
    writer.releaseLock();
  }
}

renderFrame.maxRetries = 0;

async function closeFrames() {
  "use step";

  await getWritable<DanceFrame>().close();
}

export async function danceWorkflow(
  imageBase64: string,
  speed: DanceSpeed,
  poses: string[],
) {
  "use workflow";

  for (const [index, pose] of poses.entries()) {
    await renderFrame(imageBase64, speed, pose, index);
  }
  await closeFrames();
  return poses;
}
