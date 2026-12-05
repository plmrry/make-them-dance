"use client";

import React from "react";

export const frameCount = 16;
type FrameProgress = { done: boolean; frames: readonly (string | undefined)[] };
const emptyProgress: FrameProgress = {
  done: false,
  frames: Array.from({ length: frameCount }, () => undefined),
};

function createFrameSource(runId?: string) {
  let progress = emptyProgress;

  return {
    getSnapshot: () => progress,
    subscribe: (onChange: () => void) => {
      if (!runId || progress.done) return () => {};

      const events = new EventSource(
        `/run/${encodeURIComponent(runId)}/frames`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        if (progress.done) return;

        const entry: unknown = JSON.parse(event.data);
        if (!Array.isArray(entry)) return;
        const [frameNumber, url] = entry;
        if (
          typeof frameNumber !== "number" ||
          !Number.isInteger(frameNumber) ||
          frameNumber < 1 ||
          frameNumber > frameCount ||
          typeof url !== "string" ||
          !url
        )
          return;

        const index = frameNumber - 1;
        if (progress.frames[index]) return;

        const frames = progress.frames.with(index, url);
        progress = { done: frames.every(Boolean), frames };
        if (progress.done) events.close();
        onChange();
      });

      function finish() {
        events.close();
        if (!progress.done) {
          progress = { ...progress, done: true };
          onChange();
        }
      }

      events.addEventListener("done", finish);
      events.addEventListener("error", () => {
        if (events.readyState === EventSource.CLOSED) finish();
      });

      return () => events.close();
    },
  };
}

export function useFrameProgress(runId?: string) {
  const source = React.useMemo(() => createFrameSource(runId), [runId]);
  const progress = React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => emptyProgress,
  );
  return {
    complete: progress.frames.every(Boolean),
    frames: progress.frames,
    pending: Boolean(runId) && !progress.done,
  };
}
export type useFrameProgress = typeof useFrameProgress;
