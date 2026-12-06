"use client";

import { Button } from "@base-ui/react/button";
import React from "react";
import type { WorkflowLog } from "../workflow";
import { useConsumeLogs } from "../use-consume-logs";
import { useFormattedWorkflowLogs } from "../use-formatted-workflow-logs";
import { deleteYourDataAction, submitToGalleryAction } from "./actions";

const emptyLogs: readonly WorkflowLog[] = [];
const operations = {
  delete: {
    action: deleteYourDataAction,
    buttonLabel: "Delete",
    emptyLabel: "No deletion logs yet.",
    heading: "Delete Your Data",
    metric: "delete_data",
    namespace: "delete-data",
    pendingLabel: "Deleting data…",
    waitingLabel: "Waiting for deletion logs…",
  },
  submit: {
    action: submitToGalleryAction,
    buttonLabel: "Submit",
    emptyLabel: "No submission logs yet.",
    heading: "Submit to Gallery",
    metric: "submit_to_gallery",
    namespace: "submit-to-gallery",
    pendingLabel: "Submitting…",
    waitingLabel: "Waiting for submission logs…",
  },
};

export function DeleteYourData(props: { runId?: string }) {
  return <RunDataAction operation="delete" runId={props.runId} />;
}
export type DeleteYourData = typeof DeleteYourData;

export function SubmitToGallery(props: { runId?: string }) {
  return <RunDataAction operation="submit" runId={props.runId} />;
}
export type SubmitToGallery = typeof SubmitToGallery;

function RunDataAction(props: {
  operation: keyof typeof operations;
  runId?: string;
}) {
  const operation = operations[props.operation];
  const headingId = React.useId();
  const [submission, action, pending] = React.useActionState<
    Awaited<ReturnType<typeof deleteYourDataAction>>
  >(operation.action.bind(null, props.runId), {});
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
  const operationRunId = submission.runId;
  const updateStream = React.useCallback(
    (next: { done: boolean; value: readonly WorkflowLog[] }) => {
      setStream({ ...next, runId: operationRunId });
    },
    [operationRunId],
  );
  useConsumeLogs({
    initialValue: emptyLogs,
    path: operationRunId
      ? `/run/${operationRunId}/${operation.namespace}`
      : undefined,
    setState: updateStream,
  });
  const activeStream = stream.runId === operationRunId ? stream : undefined;
  const working = pending || Boolean(operationRunId && !activeStream?.done);
  const logText = useFormattedWorkflowLogs({
    logs: activeStream?.value ?? emptyLogs,
    runId: operationRunId,
  });

  return (
    <section aria-labelledby={headingId} className="grid w-full gap-3">
      <h2 className="text-center text-3xl font-semibold" id={headingId}>
        {operation.heading}
      </h2>
      <Button
        className="w-full rounded-xl py-4 outline outline-muted-foreground transition-colors duration-500 not-inert:enabled:cursor-pointer disabled:opacity-30 inert:opacity-30 data-confirming:text-white data-[confirming=delete]:bg-red-700 data-[confirming=delete]:outline-red-700 data-[confirming=submit]:bg-green-700 data-[confirming=submit]:outline-green-700"
        data-button-metric={
          confirming ? `${operation.metric}_confirm` : operation.metric
        }
        data-confirming={confirming ? props.operation : undefined}
        disabled={working}
        inert={!props.runId}
        onClick={() => {
          if (!props.runId || working) return;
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
        {working
          ? operation.pendingLabel
          : confirming
            ? "Are you sure?"
            : operation.buttonLabel}
      </Button>
      <pre
        className="min-h-24 min-w-0 rounded-xl p-3 font-mono text-sm whitespace-pre-wrap outline outline-muted-foreground/50"
        inert
      >
        {logText || (working ? operation.waitingLabel : operation.emptyLabel)}
      </pre>
      <p className="text-center text-sm empty:hidden" role="status">
        {submission.message}
      </p>
    </section>
  );
}
