"use client";

import React from "react";
import { useConsumeLogs } from "./use-consume-logs";

export const outputFormats = [
  { extension: "gif", label: "GIF" },
  { extension: "webm", label: "WebM" },
  { extension: "mp4", label: "MP4" },
] as const;

type OutputFormat = (typeof outputFormats)[number]["extension"];
type OutputFiles = Partial<
  Record<OutputFormat, { downloadUrl: string; url: string }>
>;

function getOutputFiles(urls: readonly string[]) {
  const files: OutputFiles = {};
  for (const url of urls) {
    if (typeof url !== "string") continue;

    const downloadUrl = URL.parse(url);
    if (!downloadUrl) continue;

    const format = outputFormats.find(({ extension }) =>
      downloadUrl.pathname.endsWith(`.${extension}`),
    );
    if (!format) continue;

    downloadUrl.searchParams.set("download", "1");
    files[format.extension] = { downloadUrl: downloadUrl.toString(), url };
  }
  return files;
}

function allOutputsReceived(urls: readonly string[]) {
  const files = getOutputFiles(urls);
  return outputFormats.every(({ extension }) => files[extension]);
}

export function useOutputProgress(runId?: string) {
  const [initialValue] = React.useState<readonly string[]>(() => []);
  const [{ done, value: urls }, setState] = React.useState({
    done: false,
    value: initialValue,
  });
  useConsumeLogs({
    initialValue,
    isComplete: allOutputsReceived,
    path: runId ? `/run/${runId}/output` : undefined,
    setState,
  });

  return { done, files: getOutputFiles(urls) };
}
export type useOutputProgress = typeof useOutputProgress;
