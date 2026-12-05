"use client";

import React from "react";

export function DeleteWorkflow({
  showLocalDelete,
  deleteAction,
  deleteDataAction,
  disabledReason,
}: {
  showLocalDelete: boolean;
  deleteAction?: () => Promise<string>;
  deleteDataAction?: () => Promise<string>;
  disabledReason?: string;
}) {
  const [dataMessage, setDataMessage] = React.useState("");
  const [deletingData, startDataTransition] = React.useTransition();
  const [confirming, setConfirming] = React.useState(false);
  const [error, setError] = React.useState<string>();
  const [pending, startTransition] = React.useTransition();
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const handleOutsideClick = React.useCallback((event: MouseEvent) => {
    const button = buttonRef.current;
    if (button && !event.composedPath().includes(button)) {
      setConfirming(false);
      setError(undefined);
    }
  }, []);

  React.useEffect(() => {
    if (!confirming || pending) return;

    document.addEventListener("click", handleOutsideClick, true);
    return () =>
      document.removeEventListener("click", handleOutsideClick, true);
  }, [confirming, handleOutsideClick, pending]);

  return (
    <section
      aria-labelledby="delete-workflow-heading"
      className="grid w-full grid-cols-1 gap-8"
    >
      <h2
        className="text-center text-3xl font-semibold"
        id="delete-workflow-heading"
      >
        Admin
      </h2>
      {showLocalDelete && (
        <button
          aria-describedby={
            disabledReason ? "delete-disabled-reason" : undefined
          }
          className="w-full rounded-xl py-4 outline outline-muted-foreground transition-colors duration-500 enabled:cursor-pointer disabled:opacity-30 data-confirming:bg-red-700 data-confirming:text-white data-confirming:outline-red-700"
          data-confirming={confirming || undefined}
          disabled={pending || deletingData || !deleteAction}
          onClick={() => {
            if (!deleteAction) return;
            if (!confirming) {
              setConfirming(true);
              return;
            }

            startTransition(async () => {
              setError(undefined);
              setError(await deleteAction());
            });
          }}
          ref={buttonRef}
          type="button"
        >
          {pending
            ? "Deleting…"
            : confirming
              ? "Are you sure?"
              : "Delete workflow run"}
        </button>
      )}
      {disabledReason ? (
        <p
          className="text-center text-sm text-muted-foreground"
          id="delete-disabled-reason"
        >
          {disabledReason}
        </p>
      ) : null}
      {error ? (
        <p
          className="text-center text-sm text-red-700 dark:text-red-400"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <div className="grid gap-3">
        <button
          type="button"
          aria-describedby="delete-data-description"
          className="w-full rounded-xl py-4 outline outline-muted-foreground enabled:cursor-pointer disabled:opacity-30"
          disabled={!deleteDataAction || pending || deletingData}
          onClick={() => {
            if (
              !deleteDataAction ||
              !window.confirm(
                "Permanently delete this run’s generated frames and exports for everyone? The original upload and workflow history will remain.",
              )
            )
              return;
            startDataTransition(async () => {
              setDataMessage("");
              try {
                setDataMessage(await deleteDataAction());
              } catch {
                setDataMessage("Could not confirm deletion. Please try again.");
              }
            });
          }}
        >
          {deletingData ? "Deleting data…" : "Delete Data"}
        </button>
        <p
          id="delete-data-description"
          className="text-center text-sm text-muted-foreground"
        >
          Delete generated frames and exports for a finished run. The original
          upload and run history stay intact.
        </p>
        <p role="status" className="text-center text-sm empty:hidden">
          {dataMessage}
        </p>
      </div>
    </section>
  );
}
export type DeleteWorkflow = typeof DeleteWorkflow;
