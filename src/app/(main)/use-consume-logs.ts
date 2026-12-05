"use client";

import React from "react";

export function useConsumeLogs<T>(props: {
  initialValue: readonly T[];
  isComplete?: (value: readonly T[]) => boolean;
  path?: string;
  setState: (state: { done: boolean; value: readonly T[] }) => void;
}) {
  const { initialValue, isComplete, setState } = props;

  const start = React.useCallback(
    async function start(path: string, signal: AbortSignal) {
      let value = initialValue;
      try {
        const response = await fetch(path, { signal });
        const body = response.body;
        if (!response.ok || !body) return;

        const piped = body.pipeThrough(
          new TextDecoderStream("utf-8", {
            fatal: true,
          }),
        );

        let pending = "";
        const appendLines = (lines: string[]) => {
          const records = lines
            .filter((line) => line.trim())
            .map((line) => JSON.parse(line) as T);
          if (records.length === 0) return;

          value = [...value, ...records];
          setState({ done: false, value });
        };

        for await (const chunk of piped) {
          if (signal.aborted) return;

          const lines = (pending + chunk).split("\n");
          pending = lines.pop() ?? "";
          appendLines(lines);
          if (isComplete?.(value)) return;
        }
        if (!signal.aborted) appendLines([pending]);
      } finally {
        if (!signal.aborted) setState({ done: true, value });
      }
    },
    [initialValue, isComplete, setState],
  );

  React.useEffect(() => {
    if (!props.path) return;

    const controller = new AbortController();
    void start(props.path, controller.signal).catch(() => {});
    return () => controller.abort();
  }, [props.path, start]);
}
export type useConsumeLogs = typeof useConsumeLogs;
