"use client";

import React from "react";
import Image from "next/image";

const frameCount = 16;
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

export function FrameGrid(props: {
  frames: readonly string[];
  pending: boolean;
}) {
  return (
    <div
      aria-label="Dance frames"
      className="grid aspect-square grid-cols-4 grid-rows-4 border-t border-l border-muted-foreground/50"
      role="group"
    >
      {Array.from({ length: frameCount }, (_, index) => (
        <div
          className="relative overflow-hidden border-r border-b border-muted-foreground/50 data-pending:bg-white motion-safe:data-pending:animate-pulse"
          data-pending={
            (props.pending && index === props.frames.length) || undefined
          }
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
