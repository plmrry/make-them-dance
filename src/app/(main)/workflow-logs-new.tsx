"use client";

import { Dialog } from "@base-ui/react/dialog";
import React from "react";

export function WorkflowLogsNew(_props: { runId?: string }) {
  const [logs, setLogs] = React.useState<string[]>([]);

  const content = logs.join("\n") || "Not yet";

  const start = React.useCallback(async function start() {
    const response = await fetch(
      "/api/floober/wrun_01M93KN9PMSFVZDCPCDKRDMBKQ",
    );

    const body = response.body;

    if (!body) return;

    const piped = body.pipeThrough(
      new TextDecoderStream("utf-8", {
        fatal: true,
      }),
    );

    for await (const chunk of piped) {
      const lines = chunk
        .split("\n")
        .filter(Boolean)
        .map((string) => JSON.parse(string))
        .map(([time, category, message, what]) => {
          return `[123] ${time}: ${category}: ${message}`;
        });
      setLogs((logs) => [...lines, ...logs]);
    }
  }, []);

  React.useEffect(() => {
    void start().catch(() => {});
  }, [start]);

  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Open workflow logs"
        className="flex h-100 w-full min-w-0 cursor-pointer items-start overflow-clip border border-muted-foreground/50 p-3 text-start not-data-empty:font-mono not-data-empty:text-sm data-empty:items-center data-empty:justify-center data-empty:text-muted-foreground"
        data-empty={!logs || undefined}
      >
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-pre">
          {content}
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
            data-empty={!logs || undefined}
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
export type WorkflowLogsNew = typeof WorkflowLogsNew;
