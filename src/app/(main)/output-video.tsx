"use client";

import React from "react";

const formats = [
  { extension: "gif", label: "GIF" },
  { extension: "webm", label: "WebM" },
  { extension: "mp4", label: "MP4" },
] as const;

type OutputFormat = (typeof formats)[number]["extension"];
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
    subscribe(onChange: () => void) {
      if (!runId || progress.done) return () => {};

      const events = new EventSource(
        `/run/${encodeURIComponent(runId)}/output`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        const url: string = JSON.parse(event.data);
        const downloadUrl = new URL(url);
        const format = formats.find(({ extension }) =>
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
          done: formats.every(({ extension }) => files[extension]),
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

export function OutputVideo(props: {
  framesComplete: boolean;
  runId?: string;
}) {
  const source = React.useMemo(
    () => createOutputSource(props.runId),
    [props.runId],
  );
  const { done, files } = React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => emptyProgress,
  );
  const pending = Boolean(props.runId) && !done;
  const webmUrl = files.webm?.url;

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        {formats.map(({ extension, label }) => {
          const file = files[extension];
          return (
            <div className="grid gap-3" key={extension}>
              <a
                className="rounded-xl px-2 py-3 text-center text-sm outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
                href={file?.url}
                inert={!file}
                target="_blank"
              >
                Open {label}
              </a>
              <a
                className="rounded-xl px-2 py-3 text-center text-sm outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30 motion-safe:data-pending:animate-pulse"
                data-pending={(pending && !file) || undefined}
                download
                href={file?.downloadUrl}
                inert={!file}
              >
                Download {label}
              </a>
            </div>
          );
        })}
      </div>
      {webmUrl ? (
        <video
          aria-label="Generated dance"
          autoPlay
          className="aspect-square w-full border border-muted-foreground/50 object-contain"
          loop
          muted
          playsInline
          src={webmUrl}
        />
      ) : (
        <div
          aria-label="Empty output preview"
          className="aspect-square border border-muted-foreground/50 data-pending:bg-white motion-safe:data-pending:animate-pulse"
          data-pending={(pending && props.framesComplete) || undefined}
          role="img"
        />
      )}
    </>
  );
}
