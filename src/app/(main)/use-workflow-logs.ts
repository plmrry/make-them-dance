"use client";

import * as d3 from "d3";
import React from "react";
import type { WorkflowLog } from "./workflow";
import { formatRelativeTime } from "./format-relative-time";

const second = 1_000;
const minimumTimeWidth = 10;

function createLogSource(runId?: string) {
  const logs: { entry: WorkflowLog; offset: number }[] = [];
  let text = "";
  let lastOffset = -1;

  return {
    getSnapshot: () => text,
    subscribe: (onChange: () => void) => {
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
        const longestTime = d3.max(timedLogs, ({ time }) => time.length);
        const timeWidth =
          d3.max([minimumTimeWidth, longestTime ?? 0]) ?? minimumTimeWidth;
        text = timedLogs
          .map(({ category, message, offset, time }) => {
            const index = String(offset).padStart(3);
            const categoryLabel = `${category}:`.padStart(9);
            return `[${index}] ${time.padStart(timeWidth)}: ${categoryLabel} ${message}`;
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

export function useWorkflowLogs(runId?: string) {
  const source = React.useMemo(() => createLogSource(runId), [runId]);
  return React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => "",
  );
}
export type useWorkflowLogs = typeof useWorkflowLogs;
