import React from "react";
import { WorkflowLogs } from "./workflow-logs";

export default function LogsPage(
  props: { fallback: true } | { params: Promise<{ runId?: string }> },
) {
  return (
    <div className="grid w-full grid-cols-1 gap-4">
      <h2 className="text-center text-3xl font-semibold">Logs</h2>
      {"fallback" in props ? (
        <WorkflowLogs fallback />
      ) : (
        <React.Suspense fallback={<WorkflowLogs fallback />} name="LogsContent">
          <LogsContent params={props.params} />
        </React.Suspense>
      )}
    </div>
  );
}
export type LogsPage = typeof LogsPage;

async function LogsContent(props: { params: Promise<{ runId?: string }> }) {
  const { runId } = await props.params;
  return <WorkflowLogs key={runId} runId={runId} />;
}
