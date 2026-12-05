"use client";

import React from "react";
import type { WorkflowFrame } from "./workflow";
import { frameCount, FrameGrid } from "./frame-grid";
import { OutputVideo } from "./output-video";
import { useConsumeLogs } from "./use-consume-logs";

function getFrames(records: readonly (null | WorkflowFrame)[]) {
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

function allFramesReceived(records: readonly (null | WorkflowFrame)[]) {
  return getFrames(records).every(Boolean);
}

export function DanceResults(props: { runId?: string }) {
  const [initialValue] = React.useState<readonly (null | WorkflowFrame)[]>(
    () => [],
  );
  const [{ done, value: records }, setState] = React.useState({
    done: false,
    value: initialValue,
  });
  useConsumeLogs({
    initialValue,
    isComplete: allFramesReceived,
    path: props.runId ? `/run/${props.runId}/frames` : undefined,
    setState,
  });
  const frames = getFrames(records);
  const complete = frames.every(Boolean);
  const pending = Boolean(props.runId) && !done && !complete;

  return (
    <>
      <section
        aria-labelledby="frames-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2 className="text-center text-3xl font-semibold" id="frames-heading">
          Frames
        </h2>
        <FrameGrid frames={frames} pending={pending} />
      </section>
      <section
        aria-labelledby="output-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2 className="text-center text-3xl font-semibold" id="output-heading">
          Output
        </h2>
        <OutputVideo framesComplete={complete} runId={props.runId} />
      </section>
    </>
  );
}
export type DanceResults = typeof DanceResults;
