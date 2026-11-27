"use server";

import {
  danceErrorMessage,
  models,
  renderDance,
  type DanceSpeed,
} from "./dance-renderer";

export type { DanceSpeed } from "./dance-renderer";

export async function generateDanceFrames(
  imageBase64: string,
  speed: DanceSpeed,
) {
  if (!imageBase64 || !Object.hasOwn(models, speed))
    return { frames: [], error: "Choose a reference photo first." };
  try {
    const frames = await renderDance(imageBase64, speed);
    return { frames: frames.map((frame) => `data:image/jpeg;base64,${frame}`) };
  } catch (error) {
    return { frames: [], error: danceErrorMessage(error) };
  }
}
