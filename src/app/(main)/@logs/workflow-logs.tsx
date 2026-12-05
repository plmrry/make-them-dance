"use client";

import { Dialog } from "@base-ui/react/dialog";
import * as d3 from "d3";
import React from "react";
import type { WorkflowLog } from "../workflow";
import { formatRelativeTime } from "../format-relative-time";
import { useConsumeLogs } from "../use-consume-logs";

const second = 1_000;
const minimumTimeWidth = 10;
const emptyLogs: readonly WorkflowLog[] = [];

export function WorkflowLogs(props: { fallback?: boolean; runId?: string }) {
  const [{ value: logs }, setState] = React.useState({
    done: false,
    value: emptyLogs,
  });
  useConsumeLogs({
    initialValue: emptyLogs,
    path: props.runId ? `/run/${props.runId}/logs` : undefined,
    setState,
  });
  const [now, setNow] = React.useState(Date.now);
  const refreshTime = React.useCallback(() => setNow(Date.now()), []);
  const timedLogs = logs.map(([timestamp, category, message], offset) => ({
    category,
    message,
    offset,
    time: formatRelativeTime(Date.parse(timestamp), now),
  }));
  const timeWidth =
    d3.max([
      minimumTimeWidth,
      d3.max(timedLogs, (log) => log.time.length) ?? 0,
    ]) ?? minimumTimeWidth;
  const content =
    timedLogs
      .toReversed()
      .map(({ category, message, offset, time }) => {
        const index = String(offset).padStart(3);
        const categoryLabel = `${category}:`.padStart(9);
        return `[${index}] ${time.padStart(timeWidth)}: ${categoryLabel} ${message}`;
      })
      .join("\n") || "No logs yet";
  const empty = logs.length === 0 || undefined;

  React.useEffect(() => {
    if (!props.runId) return;

    const timer = setInterval(refreshTime, second);
    return () => clearInterval(timer);
  }, [props.runId, refreshTime]);

  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Open workflow logs"
        className="flex h-100 w-full min-w-0 cursor-pointer items-start overflow-clip border border-muted-foreground/50 p-3 text-start not-data-empty:font-mono not-data-empty:text-sm data-empty:items-center data-empty:justify-center data-empty:text-muted-foreground"
        data-empty={empty}
        disabled={props.fallback}
      >
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-pre">
          {props.fallback ? "Loading logs…" : content}
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Popup className="fixed inset-0 z-50 m-auto flex h-[90dvh] w-[min(90dvw,40rem)] flex-col overflow-hidden rounded-lg border border-muted-foreground/50 bg-background text-foreground shadow-xl">
          <Dialog.Title className="shrink-0 border-be border-muted-foreground/50 p-3 text-center text-2xl font-semibold">
            Logs
          </Dialog.Title>
          <div
            aria-label="Workflow log entries"
            className="min-h-0 flex-1 overflow-auto p-3 whitespace-pre not-data-empty:font-mono not-data-empty:text-sm data-empty:grid data-empty:place-items-center data-empty:text-muted-foreground"
            data-empty={empty}
            role="region"
            tabIndex={0}
          >
            {content}
          </div>
          <footer className="flex shrink-0 justify-end border-bs border-muted-foreground/50 p-3">
            <Dialog.Close className="cursor-pointer rounded-md border border-muted-foreground/50 px-4 py-2">
              Close
            </Dialog.Close>
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export type WorkflowLogs = typeof WorkflowLogs;
