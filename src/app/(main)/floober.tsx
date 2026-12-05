"use client";

import React from "react";
import type { WorkflowLog } from "./workflow";
import { useConsumeLogs } from "./use-consume-logs";

export function Floober() {
  const [initialValue] = React.useState<readonly WorkflowLog[]>(() => []);
  const [{ value: logs }, setState] = React.useState({
    done: false,
    value: initialValue,
  });
  useConsumeLogs({
    initialValue,
    path: "/run/wrun_01M93KN9PMSFVZDCPCDKRDMBKQ/logs",
    setState,
  });

  return (
    <>
      <button>FLOOBER</button>
      {logs.map((log, index) => (
        <p key={index}>{log[0]}</p>
      ))}
    </>
  );
}
export type Floober = typeof Floober;
