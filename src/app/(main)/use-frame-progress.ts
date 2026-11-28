"use client";

import React from "react";

export const frameCount = 16;
type FrameProgress = { done: boolean; frames: readonly string[] };
const emptyProgress: FrameProgress = { done: false, frames: [] };

function createFrameSource(runId?: string) {
  let progress = emptyProgress;

  return {
    getSnapshot: () => progress,
    subscribe(onChange: () => void) {
      if (!runId || progress.done) return () => {};

      const events = new EventSource(
        `/run/${encodeURIComponent(runId)}/frames`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        const url: string = JSON.parse(event.data);
        if (progress.done || progress.frames.includes(url)) return;

        const frames = [...progress.frames, url];
        progress = { done: frames.length === frameCount, frames };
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
    complete: progress.frames.length === frameCount,
    frames: progress.frames,
    pending: Boolean(runId) && !progress.done,
  };
}
