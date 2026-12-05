"use client";

import { Button } from "@base-ui/react/button";
import React from "react";
import type { WorkflowLog } from "../workflow";
import { useConsumeLogs } from "../use-consume-logs";
import { useFormattedWorkflowLogs } from "../use-formatted-workflow-logs";
import { deleteYourDataAction } from "./actions";

const emptyLogs: readonly WorkflowLog[] = [];

export function DeleteYourData(props: { runId?: string }) {
  const [submission, action, pending] = React.useActionState<
    Awaited<ReturnType<typeof deleteYourDataAction>>
  >(deleteYourDataAction.bind(null, props.runId), {});
  const [confirmingRunId, setConfirmingRunId] = React.useState<string>();
  const confirming =
    confirmingRunId !== undefined && confirmingRunId === props.runId;
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!confirming) return;

    function resetOnOutsideClick(event: MouseEvent) {
      const button = buttonRef.current;
      if (button && !event.composedPath().includes(button))
        setConfirmingRunId(undefined);
    }

    document.addEventListener("click", resetOnOutsideClick, true);
    return () =>
      document.removeEventListener("click", resetOnOutsideClick, true);
  }, [confirming]);

  const [stream, setStream] = React.useState<{
    done: boolean;
    runId?: string;
    value: readonly WorkflowLog[];
  }>({ done: false, value: emptyLogs });
  const deletionRunId = submission.runId;
  const updateStream = React.useCallback(
    (next: { done: boolean; value: readonly WorkflowLog[] }) => {
      setStream({ ...next, runId: deletionRunId });
    },
    [deletionRunId],
  );
  useConsumeLogs({
    initialValue: emptyLogs,
    path: deletionRunId ? `/run/${deletionRunId}/delete-data` : undefined,
    setState: updateStream,
  });
  const activeStream = stream.runId === deletionRunId ? stream : undefined;
  const deleting = pending || Boolean(deletionRunId && !activeStream?.done);
  const logText = useFormattedWorkflowLogs({
    logs: activeStream?.value ?? emptyLogs,
    runId: deletionRunId,
  });

  return (
    <section
      aria-labelledby="delete-your-data-heading"
      className="grid w-full gap-3"
    >
      <h2
        className="text-center text-3xl font-semibold"
        id="delete-your-data-heading"
      >
        Delete Your Data
      </h2>
      <Button
        className="w-full rounded-xl py-4 outline outline-muted-foreground transition-colors duration-500 not-inert:enabled:cursor-pointer disabled:opacity-30 inert:opacity-30 data-confirming:bg-red-700 data-confirming:text-white data-confirming:outline-red-700"
        data-confirming={confirming || undefined}
        disabled={deleting}
        inert={!props.runId}
        onClick={() => {
          if (!props.runId || deleting) return;
          if (!confirming) {
            setConfirmingRunId(props.runId);
            return;
          }

          setConfirmingRunId(undefined);
          React.startTransition(action);
        }}
        ref={buttonRef}
        type="button"
      >
        {deleting ? "Deleting data…" : confirming ? "Are you sure?" : "Delete"}
      </Button>
      <pre
        className="min-h-24 min-w-0 rounded-xl p-3 font-mono text-sm whitespace-pre-wrap outline outline-muted-foreground/50"
        inert
      >
        {logText ||
          (deleting ? "Waiting for deletion logs…" : "No deletion logs yet.")}
      </pre>
      <p className="text-center text-sm empty:hidden" role="status">
        {submission.message}
      </p>
    </section>
  );
}
export type DeleteYourData = typeof DeleteYourData;
