"use client";

import React from "react";

export function DeleteWorkflow({
  deleteAction,
  disabledReason,
}: {
  deleteAction?: () => Promise<string>;
  disabledReason?: string;
}) {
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
      <button
        className="w-full rounded-xl py-4 outline outline-muted-foreground transition-colors duration-500 enabled:cursor-pointer disabled:opacity-30 data-confirming:bg-red-700 data-confirming:text-white data-confirming:outline-red-700"
        data-confirming={confirming || undefined}
        aria-describedby={disabledReason ? "delete-disabled-reason" : undefined}
        disabled={pending || !deleteAction}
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
      {disabledReason ? (
        <p
          id="delete-disabled-reason"
          className="text-center text-sm text-muted-foreground"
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
    </section>
  );
}
