"use client";

import { FrameGrid } from "./frame-grid";
import { OutputVideo } from "./output-video";
import { useFrameProgress } from "./use-frame-progress";

export function DanceResults(props: { runId?: string }) {
  const { complete, frames, pending } = useFrameProgress(props.runId);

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
