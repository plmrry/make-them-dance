"use server";

import type { DanceJobReference } from "./dance-job";
import type { DanceSpeed } from "./models";
import {
  listRecentDanceJobs,
  readDanceJob,
  readDanceLogs,
  startDanceJob,
} from "./dance-job";
import { models } from "./models";

export async function startDanceGeneration(
  imageBase64: string,
  speed: DanceSpeed,
) {
  if (!imageBase64 || !Object.hasOwn(models, speed))
    return { error: "Choose a reference photo first." };
  try {
    return await startDanceJob(imageBase64, speed);
  } catch (error) {
    return {
      error:
        error instanceof Error && error.message
          ? error.message
          : "Could not start this dance.",
    };
  }
}

export async function getDanceGeneration(runId: string, token: string) {
  try {
    const result = await readDanceJob(runId, token);
    if (!result) return { status: "error" as const, error: "Dance not found." };
    if (result.status !== "completed") return { status: result.status };
    return {
      status: result.status,
      frames: result.frames.map(
        ({ base64, mediaType }) => `data:${mediaType};base64,${base64}`,
      ),
    };
  } catch (error) {
    return {
      status: "error" as const,
      error:
        error instanceof Error && error.message
          ? error.message
          : "Could not render this dance. Try again or choose another reference photo.",
    };
  }
}

export async function getRecentDanceRuns(jobs: DanceJobReference[]) {
  try {
    return await listRecentDanceJobs(jobs);
  } catch {
    return null;
  }
}

export async function getDanceLogs(
  runId: string,
  token: string,
  startIndex: number,
) {
  return readDanceLogs(runId, token, startIndex);
}
