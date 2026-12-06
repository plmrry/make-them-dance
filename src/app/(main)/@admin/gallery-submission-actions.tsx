"use client";

import { Button } from "@base-ui/react/button";
import React from "react";
import {
  approveGallerySubmissionAction,
  rejectGallerySubmissionAction,
} from "./actions";

export function GallerySubmissionActions(props: { runId: string }) {
  const [approvalMessage, approve, approving] = React.useActionState(
    approveGallerySubmissionAction.bind(null, props.runId),
    "",
  );
  const [rejectionMessage, reject, rejecting] = React.useActionState(
    rejectGallerySubmissionAction.bind(null, props.runId),
    "",
  );
  const pending = approving || rejecting;
  const message = rejectionMessage || approvalMessage;

  return (
    <form
      action={approve}
      className="pointer-events-none absolute inset-0 flex flex-wrap content-center items-center justify-center gap-2 bg-black/50 p-1 opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 data-[error=true]:pointer-events-auto data-[error=true]:opacity-100"
      data-error={Boolean(message)}
    >
      <Button
        className="rounded-md bg-foreground px-2 py-1 text-sm font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white enabled:cursor-pointer disabled:opacity-60"
        data-button-metric="gallery_submission_approve"
        disabled={pending}
        type="submit"
      >
        {approving ? "Approving…" : "Approve"}
      </Button>
      <Button
        className="rounded-md bg-background px-2 py-1 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white enabled:cursor-pointer disabled:opacity-60"
        data-button-metric="gallery_submission_reject"
        disabled={pending}
        formAction={reject}
        type="submit"
      >
        {rejecting ? "Deleting…" : "Reject"}
      </Button>
      {message && (
        <p
          className="w-full rounded-md bg-background p-1 text-center text-xs text-foreground"
          role="status"
        >
          {message}
        </p>
      )}
    </form>
  );
}
export type GallerySubmissionActions = typeof GallerySubmissionActions;
