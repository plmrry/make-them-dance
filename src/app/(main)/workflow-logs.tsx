"use client";

import React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { format } from "d3";

const second = 1_000;
const largerTimeUnits = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;
const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: "always",
  style: "short",
});
const formatImageNumber = format("2d");

type LogEntry = { message: string; offset: number; timestamp?: string };

function formatLogTime(timestamp: string | undefined, now: number) {
  const seconds = (Date.parse(timestamp ?? "") - now) / second;
  if (Number.isNaN(seconds)) return "Time unavailable";

  const age = Math.abs(seconds);
  const [unit, secondsPerUnit] = largerTimeUnits.find(
    ([, size]) => age >= size,
  ) ?? ["second", 1];
  return relativeTime.format(Math.trunc(seconds / secondsPerUnit), unit);
}

function createLogSource(runId?: string) {
  const logs: LogEntry[] = [];
  let text = "";
  let lastOffset = -1;

  return {
    getSnapshot: () => text,
    subscribe(onChange: () => void) {
      if (!runId) return () => {};

      const refresh = () => {
        const now = Date.now();
        const offsetWidth = String(lastOffset).length + 2;
        const timedLogs = logs.map((log) => ({
          log,
          time: formatLogTime(log.timestamp, now),
        }));
        const timeWidth = timedLogs.reduce(
          (width, { time }) => Math.max(width, time.length),
          13,
        );
        text = timedLogs
          .map(({ log, time }) => {
            const offset = `[${log.offset}]`.padEnd(offsetWidth);
            const message = log.message.replace(
              /^(?:Image +(\d+): )?(Workflow:|Step:|Agent:)(?= |$)/,
              (_, imageNumber: string | undefined, label: string) => {
                const imageLabel = imageNumber
                  ? `Image ${formatImageNumber(Number(imageNumber))}:`
                  : "";
                return `${imageLabel.padStart(10)} ${label.padStart(9)}`;
              },
            );
            return `${offset} ${time.padStart(timeWidth)}: ${message}`;
          })
          .join("\n");
        onChange();
      };
      const events = new EventSource(`/api/logs/${encodeURIComponent(runId)}`);
      events.addEventListener("message", (event: MessageEvent<string>) => {
        const offset = Number(event.lastEventId);
        if (offset <= lastOffset) return;

        const entry: Omit<LogEntry, "offset"> = JSON.parse(event.data);
        logs.unshift({ ...entry, offset });
        lastOffset = offset;
        refresh();
      });
      events.addEventListener("done", () => events.close());

      const timer = setInterval(refresh, second);
      return () => {
        clearInterval(timer);
        events.close();
      };
    },
  };
}

export function WorkflowLogs(props: { runId?: string }) {
  const source = React.useMemo(
    () => createLogSource(props.runId),
    [props.runId],
  );
  const logs = React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => "",
  );
  const content = logs || "No logs yet";

  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Open workflow logs"
        className="flex h-50 w-full cursor-pointer items-start overflow-clip border border-muted-foreground/50 p-3 text-left wrap-anywhere whitespace-pre-wrap not-data-empty:font-mono not-data-empty:text-sm data-empty:items-center data-empty:justify-center data-empty:text-muted-foreground"
        data-empty={!logs || undefined}
      >
        {content}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Popup className="fixed inset-0 z-50 m-auto flex h-[90dvh] w-[min(90dvw,40rem)] flex-col overflow-hidden rounded-lg border border-muted-foreground/50 bg-background text-foreground shadow-xl">
          <Dialog.Title className="shrink-0 border-b border-muted-foreground/50 p-3 text-center text-2xl font-semibold">
            Workflow
          </Dialog.Title>
          <div
            aria-label="Workflow log entries"
            className="min-h-0 flex-1 overflow-y-auto p-3 wrap-anywhere whitespace-pre-wrap not-data-empty:font-mono not-data-empty:text-sm data-empty:grid data-empty:place-items-center data-empty:text-muted-foreground"
            data-empty={!logs || undefined}
            role="region"
            tabIndex={0}
          >
            {content}
          </div>
          <footer className="flex shrink-0 justify-end border-t border-muted-foreground/50 p-3">
            <Dialog.Close className="cursor-pointer rounded-md border border-muted-foreground/50 px-4 py-2">
              Close
            </Dialog.Close>
          </footer>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
