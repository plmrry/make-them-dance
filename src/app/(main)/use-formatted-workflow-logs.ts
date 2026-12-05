"use client";

import * as d3 from "d3";
import React from "react";
import type { WorkflowLog } from "./workflow";
import { formatRelativeTime } from "./format-relative-time";

const second = 1_000;
const minimumTimeWidth = 10;

export function useFormattedWorkflowLogs(props: {
  logs: readonly WorkflowLog[];
  runId?: string;
}) {
  const [now, setNow] = React.useState(Date.now);

  React.useEffect(() => {
    if (!props.runId) return;

    const timer = setInterval(() => setNow(Date.now()), second);
    return () => clearInterval(timer);
  }, [props.runId]);

  const timedLogs = props.logs.map(
    ([timestamp, category, message], offset) => ({
      category,
      message,
      offset,
      time: formatRelativeTime(Date.parse(timestamp), now),
    }),
  );
  const timeWidth =
    d3.max([
      minimumTimeWidth,
      d3.max(timedLogs, (log) => log.time.length) ?? 0,
    ]) ?? minimumTimeWidth;

  return timedLogs
    .toReversed()
    .map(({ category, message, offset, time }) => {
      const index = String(offset).padStart(3);
      const categoryLabel = `${category}:`.padStart(9);
      return `[${index}] ${time.padStart(timeWidth)}: ${categoryLabel} ${message}`;
    })
    .join("\n");
}
export type useFormattedWorkflowLogs = typeof useFormattedWorkflowLogs;
