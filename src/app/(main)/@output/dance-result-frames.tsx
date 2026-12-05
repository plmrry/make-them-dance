"use client";

import * as d3 from "d3";
import Image from "next/image";
import React from "react";
import type { WorkflowFrame } from "../workflow";
import { getDanceMediaUrl } from "../dance-media-url";
import { useConsumeLogs } from "../use-consume-logs";

const frameCount = 16;
const frameIndices = d3.range(frameCount);
const initialFrames: readonly (null | WorkflowFrame)[] = [];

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

    frames[frameNumber - 1] = getDanceMediaUrl(message);
  }
  return frames;
}

function allFramesReceived(records: readonly (null | WorkflowFrame)[]) {
  return getFrames(records).every(Boolean);
}

function useDanceResultFrameStream(props: {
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

export function DanceResultFrames(props: { runId?: string }) {
  const [{ done, value: records }, setState] = React.useState({
    done: false,
    value: initialFrames,
  });
  useDanceResultFrameStream({ runId: props.runId, setState });
  const frames = getFrames(records);
  const pending = Boolean(props.runId) && !done && !frames.every(Boolean);

  return (
    <section
      aria-labelledby="frames-heading"
      className="grid w-full grid-cols-1 gap-8"
    >
      <h2 className="text-center text-3xl font-semibold" id="frames-heading">
        Frames
      </h2>
      <FrameGrid frames={frames} pending={pending} />
    </section>
  );
}
export type DanceResultFrames = typeof DanceResultFrames;

function FrameGrid(props: {
  frames: readonly (string | undefined)[];
  pending: boolean;
}) {
  return (
    <div
      aria-label="Dance frames"
      className="grid aspect-square grid-cols-4 grid-rows-4 gap-4 [rule:solid_thin_rgb(from_white_r_g_b/40%)]"
      role="group"
    >
      {frameIndices.map((index) => (
        <div
          aria-busy={(props.pending && !props.frames[index]) || undefined}
          className="relative overflow-hidden aria-busy:animate-pulse aria-busy:bg-white"
          key={index}
        >
          {props.frames[index] && (
            <Image
              alt={`Dance frame ${index + 1}`}
              className="object-cover"
              fill
              loading="eager"
              src={props.frames[index]}
              unoptimized
            />
          )}
        </div>
      ))}
    </div>
  );
}
