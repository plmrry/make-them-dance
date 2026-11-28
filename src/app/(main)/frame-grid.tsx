"use client";

import React from "react";
import Image from "next/image";

const frameCount = 16;
const emptyFrames: readonly string[] = [];

function createFrameSource(runId?: string) {
  let frames = emptyFrames;

  return {
    getSnapshot: () => frames,
    subscribe(onChange: () => void) {
      if (!runId) return () => {};

      const events = new EventSource(
        `/api/frames/${encodeURIComponent(runId)}`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        const url: string = JSON.parse(event.data);
        if (frames.includes(url)) return;

        frames = [...frames, url];
        onChange();
        if (frames.length === frameCount) events.close();
      });
      events.addEventListener("done", () => events.close());

      return () => events.close();
    },
  };
}

export function FrameGrid(props: { runId?: string }) {
  const source = React.useMemo(
    () => createFrameSource(props.runId),
    [props.runId],
  );
  const frames = React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => emptyFrames,
  );

  return (
    <div
      aria-label="Dance frames"
      className="grid aspect-square grid-cols-4 grid-rows-4 border-t border-l border-muted-foreground/50"
      role="group"
    >
      {Array.from({ length: frameCount }, (_, index) => (
        <div
          className="relative overflow-hidden border-r border-b border-muted-foreground/50"
          key={index}
        >
          {frames[index] && (
            <Image
              alt={`Dance frame ${index + 1}`}
              className="object-cover"
              fill
              loading="eager"
              src={frames[index]}
              unoptimized
            />
          )}
        </div>
      ))}
    </div>
  );
}
