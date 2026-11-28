"use client";

import { outputFormats, useOutputProgress } from "./use-output-progress";

export function OutputVideo(props: {
  framesComplete: boolean;
  runId?: string;
}) {
  const { done, files } = useOutputProgress(props.runId);
  const pending = Boolean(props.runId) && !done;
  const webmUrl = files.webm?.url;

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        {outputFormats.map(({ extension, label }) => {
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
