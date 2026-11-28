"use client";

import React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { format } from "d3";
import type { WorkflowLog } from "./workflow";
import { formatRelativeTime } from "./format-relative-time";

const second = 1_000;
const formatImageNumber = format("2d");

function createLogSource(runId?: string) {
  const logs: { entry: WorkflowLog; offset: number }[] = [];
  let text = "";
  let lastOffset = -1;

  return {
    getSnapshot: () => text,
    subscribe(onChange: () => void) {
      if (!runId) return () => {};

      const refresh = () => {
        const now = Date.now();
        const timedLogs = logs.map(
          ({ entry: [timestamp, category, message], offset }) => ({
            category,
            message,
            offset,
            time: formatRelativeTime(Date.parse(timestamp), now),
          }),
        );
        const timeWidth = timedLogs.reduce(
          (width, { time }) => Math.max(width, time.length),
          13,
        );
        text = timedLogs
          .map(({ category, message, offset, time }) => {
            const index = String(offset).padStart(3);
            const categoryLabel = `${category}:`.padStart(9);
            const formattedMessage = message.replace(
              /^Image +(\d+):/,
              (_, imageNumber: string) =>
                `Image ${formatImageNumber(Number(imageNumber))}:`,
            );
            return `[${index}] ${time.padStart(timeWidth)}: ${categoryLabel} ${formattedMessage}`;
          })
          .join("\n");
        onChange();
      };
      const events = new EventSource(`/run/${encodeURIComponent(runId)}/logs`);
      events.addEventListener("message", (event: MessageEvent<string>) => {
        const offset = Number(event.lastEventId);
        if (offset <= lastOffset) return;

        const entry: WorkflowLog = JSON.parse(event.data);
        logs.unshift({ entry, offset });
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
        className="flex h-100 w-full cursor-pointer items-start overflow-clip border border-muted-foreground/50 p-3 text-left wrap-anywhere whitespace-pre-wrap not-data-empty:font-mono not-data-empty:text-sm data-empty:items-center data-empty:justify-center data-empty:text-muted-foreground"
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
