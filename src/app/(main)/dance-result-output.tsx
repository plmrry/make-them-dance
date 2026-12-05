"use client";

import React from "react";
import { OutputVideo } from "./output-video";
import {
  allFramesReceived,
  useDanceResultFrameStream,
} from "./use-dance-result-frame-stream";

export function DanceResultOutput(props: { runId?: string }) {
  const [framesComplete, setFramesComplete] = React.useState(false);
  const handleFrames = React.useCallback<
    Parameters<useDanceResultFrameStream>[0]["setState"]
  >((state) => {
    if (state.done && allFramesReceived(state.value)) setFramesComplete(true);
  }, []);
  useDanceResultFrameStream({ runId: props.runId, setState: handleFrames });

  return (
    <section
      aria-labelledby="output-heading"
      className="grid w-full grid-cols-1 gap-8"
    >
      <h2 className="text-center text-3xl font-semibold" id="output-heading">
        Output
      </h2>
      <OutputVideo framesComplete={framesComplete} runId={props.runId} />
    </section>
  );
}
export type DanceResultOutput = typeof DanceResultOutput;
