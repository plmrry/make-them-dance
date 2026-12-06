"use client";

import { track } from "@vercel/analytics";
import Image from "next/image";
import React from "react";
import type { WorkflowOutput } from "../workflow";
import { getDanceMediaUrl } from "../dance-media-url";
import { useConsumeLogs } from "../use-consume-logs";

const outputFormats = [
  { extension: "gif", label: "GIF" },
  { extension: "webm", label: "WebM" },
  { extension: "mp4", label: "MP4" },
] as const;

type OutputFormat = (typeof outputFormats)[number]["extension"];
type OutputFiles = Partial<
  Record<OutputFormat, { downloadUrl: string; url: string }>
>;

function getOutputFiles(messages: readonly (string | WorkflowOutput)[]) {
  const files: OutputFiles = {};
  for (const message of messages) {
    if (typeof message !== "string" && message?.type !== "file") continue;

    const url = typeof message === "string" ? message : message.url;
    if (typeof url !== "string") continue;

    const downloadUrl = URL.parse(url);
    if (!downloadUrl) continue;

    const format = outputFormats.find(({ extension }) =>
      downloadUrl.pathname.endsWith(`.${extension}`),
    );
    if (!format) continue;

    downloadUrl.searchParams.set("download", "1");
    files[format.extension] = {
      downloadUrl: getDanceMediaUrl(downloadUrl.href),
      url: getDanceMediaUrl(url),
    };
  }
  return files;
}

function allOutputsReceived(messages: readonly (string | WorkflowOutput)[]) {
  const files = getOutputFiles(messages);
  return outputFormats.every(({ extension }) => files[extension]);
}

function useOutputProgress(runId?: string) {
  const [initialValue] = React.useState<readonly (string | WorkflowOutput)[]>(
    () => [],
  );
  const [{ done, value: messages }, setState] = React.useState({
    done: false,
    value: initialValue,
  });
  useConsumeLogs({
    initialValue,
    isComplete: allOutputsReceived,
    path: runId ? `/run/${runId}/output` : undefined,
    setState,
  });

  const files = getOutputFiles(messages);
  const rendering =
    messages.some(
      (message) => typeof message === "object" && message?.type === "rendering",
    ) || Object.keys(files).length > 0;
  return { done, files, rendering };
}

export function DanceResultOutput(props: { runId?: string }) {
  const { done, files, rendering } = useOutputProgress(props.runId);
  const pending = Boolean(props.runId) && !done;

  return (
    <section
      aria-labelledby="output-heading"
      className="grid w-full grid-cols-1 gap-8"
    >
      <h2 className="text-center text-3xl font-semibold" id="output-heading">
        Output
      </h2>
      <OutputPreview files={files} pending={pending} rendering={rendering} />
    </section>
  );
}
export type DanceResultOutput = typeof DanceResultOutput;

function OutputPreview(props: {
  files: OutputFiles;
  pending: boolean;
  rendering: boolean;
}) {
  const gifUrl = props.files.gif?.url;
  const webmUrl = props.pending ? undefined : props.files.webm?.url;

  return (
    <>
      {gifUrl ? (
        <Image
          alt="Generated dance"
          className="aspect-square w-full border border-muted-foreground/50 object-contain"
          height={720}
          src={gifUrl}
          unoptimized
          width={720}
        />
      ) : webmUrl ? (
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
          data-pending={(props.pending && props.rendering) || undefined}
          role="img"
        />
      )}
      <div className="grid grid-cols-3 gap-3">
        {outputFormats.map(({ extension, label }) => {
          const file = props.files[extension];
          return (
            <div className="grid gap-3" key={extension}>
              <a
                className="rounded-xl px-2 py-3 text-center text-sm outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
                data-button-metric={`output_open_${extension}`}
                href={file?.url}
                inert={!file}
                onClick={() =>
                  track("Open Dance Output", { format: extension })
                }
                target="_blank"
              >
                Open {label}
              </a>
              <a
                className="rounded-xl px-2 py-3 text-center text-sm outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30 motion-safe:data-pending:animate-pulse"
                data-button-metric={`output_download_${extension}`}
                data-pending={(props.pending && !file) || undefined}
                download
                href={file?.downloadUrl}
                inert={!file}
                onClick={() =>
                  track("Download Dance Output", { format: extension })
                }
              >
                Download {label}
              </a>
            </div>
          );
        })}
      </div>
    </>
  );
}
