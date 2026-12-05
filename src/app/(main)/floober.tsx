"use client";

import React from "react";

export function Floober() {
  const [logs, setLogs] = React.useState<any[]>([]);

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
      const lines = chunk.split("\n").filter(Boolean);
      console.log("LINES", lines);
    }
  }, []);

  React.useEffect(() => {
    void start().catch(() => {});
  }, [start]);

  return (
    <>
      <button>FLOOBER</button>
      {logs.map((log, index) => (
        <p key={index}>{log[0]}</p>
      ))}
    </>
  );
}
