"use client";

import React from "react";

export const outputFormats = [
  { extension: "gif", label: "GIF" },
  { extension: "webm", label: "WebM" },
  { extension: "mp4", label: "MP4" },
] as const;

type OutputFormat = (typeof outputFormats)[number]["extension"];
type OutputFiles = Partial<
  Record<OutputFormat, { downloadUrl: string; url: string }>
>;
const emptyProgress: { done: boolean; files: OutputFiles } = {
  done: false,
  files: {},
};

function createOutputSource(runId?: string) {
  let progress = emptyProgress;

  return {
    getSnapshot: () => progress,
    subscribe: (onChange: () => void) => {
      if (!runId || progress.done) return () => {};

      const events = new EventSource(
        `/run/${encodeURIComponent(runId)}/output`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        const url: string = JSON.parse(event.data);
        const downloadUrl = new URL(url);
        const format = outputFormats.find(({ extension }) =>
          downloadUrl.pathname.endsWith(`.${extension}`),
        );
        if (
          progress.done ||
          !format ||
          progress.files[format.extension]?.url === url
        )
          return;

        downloadUrl.searchParams.set("download", "1");
        const files = {
          ...progress.files,
          [format.extension]: { downloadUrl: downloadUrl.toString(), url },
        };
        progress = {
          done: outputFormats.every(({ extension }) => files[extension]),
          files,
        };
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

export function useOutputProgress(runId?: string) {
  const source = React.useMemo(() => createOutputSource(runId), [runId]);
  return React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => emptyProgress,
  );
}
export type useOutputProgress = typeof useOutputProgress;
