import crypto from "node:crypto";
import { getRun, start } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { getWorld } from "workflow/runtime";
import type { DanceFrame } from "./dance-workflow";
import type { DanceSpeed } from "./models";
import { planDance } from "./dance-renderer";
import { DANCE_LOG_STREAM, danceWorkflow } from "./dance-workflow";

export type DanceJobReference = { runId: string; token: string };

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

async function findDanceJob(runId: string, token: string) {
  if (typeof runId !== "string" || typeof token !== "string") return null;
  const world = await getWorld();
  const details = await world.runs
    .get(runId, { resolveData: "none" })
    .catch((error) => {
      if (WorkflowRunNotFoundError.is(error)) return null;
      throw error;
    });
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  if (details?.attributes?.danceTokenHash !== tokenHash) return null;
  return details;
}

export async function listRecentDanceJobs(jobs: DanceJobReference[]) {
  const matches = await Promise.all(
    jobs.slice(0, 6).map(({ runId, token }) => findDanceJob(runId, token)),
  );
  return matches
    .filter((run) => run !== null)
    .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
    .map(({ createdAt, runId, status }) => ({
      createdAt: createdAt.toISOString(),
      runId,
      status,
    }));
}

export type DanceJobSummary = Awaited<
  ReturnType<typeof listRecentDanceJobs>
>[number];

export async function readDanceLogs(
  runId: string,
  token: string,
  startIndex: number,
) {
  if (!Number.isSafeInteger(startIndex) || startIndex < 0) return null;
  if (!(await findDanceJob(runId, token))) return null;

  const stream = getRun(runId).getReadable<string>({
    namespace: DANCE_LOG_STREAM,
    startIndex,
  });
  const tailIndex = await stream.getTailIndex();
  const limit = Math.min(tailIndex - startIndex + 1, 250);
  const lines: string[] = [];
  if (limit > 0) {
    for await (const line of stream) {
      lines.push(line);
      if (lines.length === limit) break;
    }
  }
  return {
    hasMore: lines.length > 0 && startIndex + lines.length <= tailIndex,
    lines,
  };
}

export async function readDanceJob(runId: string, token: string) {
  const details = await findDanceJob(runId, token);
  if (!details) return null;
  const { status } = details;
  if (status === "pending" || status === "running") return { status };

  const run = getRun<string[]>(runId);
  const poses = await run.returnValue;
  const frames = new Map<number, DanceFrame>();
  for await (const frame of run.getReadable<DanceFrame>()) {
    frames.set(frame.index, frame);
  }
  return {
    frames: poses.map((_, index) => {
      const frame = frames.get(index);
      if (!frame) throw new Error("No dance frame returned");
      return frame;
    }),
    poses,
    status: "completed" as const,
  };
}
