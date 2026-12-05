"use client";

import type { WorkflowFrame } from "./workflow";
import { frameCount } from "./frame-grid";
import { useConsumeLogs } from "./use-consume-logs";

export const initialFrames: readonly (null | WorkflowFrame)[] = [];

export function getFrames(records: readonly (null | WorkflowFrame)[]) {
  const frames: (string | undefined)[] = Array.from({ length: frameCount });
  for (const frame of records) {
    if (!frame) continue;

    const { frameNumber, message } = frame;
    if (
      !Number.isInteger(frameNumber) ||
      frameNumber < 1 ||
      frameNumber > frameCount ||
      typeof message !== "string" ||
      !message ||
      frames[frameNumber - 1]
    ) {
      continue;
    }

    frames[frameNumber - 1] = message;
  }
  return frames;
}
export type getFrames = typeof getFrames;

export function allFramesReceived(records: readonly (null | WorkflowFrame)[]) {
  return getFrames(records).every(Boolean);
}
export type allFramesReceived = typeof allFramesReceived;

export function useDanceResultFrameStream(props: {
  runId?: string;
  setState: (state: { done: boolean; value: typeof initialFrames }) => void;
}) {
  useConsumeLogs({
    initialValue: initialFrames,
    isComplete: allFramesReceived,
    path: props.runId ? `/run/${props.runId}/frames` : undefined,
    setState: props.setState,
  });
}
export type useDanceResultFrameStream = typeof useDanceResultFrameStream;
