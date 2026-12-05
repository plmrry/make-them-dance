"use client";

import React from "react";
import { FrameGrid } from "./frame-grid";
import {
  getFrames,
  initialFrames,
  useDanceResultFrameStream,
} from "./use-dance-result-frame-stream";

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
