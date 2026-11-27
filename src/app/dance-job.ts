import crypto from "node:crypto";
import { getRun, start } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import { planDance, type DanceSpeed } from "./dance-renderer";
import { danceWorkflow, type DanceFrame } from "./dance-workflow";

export async function startDanceJob(imageBase64: string, speed: DanceSpeed) {
  const token = crypto.randomBytes(32).toString("hex");
  const { runId } = await start(
    danceWorkflow,
    [imageBase64, speed, planDance()],
    {
      attributes: {
        danceTokenHash: crypto.createHash("sha256").update(token).digest("hex"),
      },
    },
  );
  return { runId, token };
}

export async function readDanceJob(runId: string, token: string) {
  const world = await getWorld();
  const details = await world.runs
    .get(runId, { resolveData: "none" })
    .catch((error) => {
      if (WorkflowRunNotFoundError.is(error)) return null;
      throw error;
    });
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  if (details?.attributes?.danceTokenHash !== tokenHash) return null;

  const { status } = details;
  if (status === "pending" || status === "running") return { status };

  const run = getRun<string[]>(runId);
  const poses = await run.returnValue;
  const frames = new Map<number, DanceFrame>();
  for await (const frame of run.getReadable<DanceFrame>()) {
    frames.set(frame.index, frame);
  }
  return {
    status: "completed" as const,
    poses,
    frames: poses.map((_, index) => {
      const frame = frames.get(index);
      if (!frame) throw new Error("No dance frame returned");
      return frame;
    }),
  };
}
