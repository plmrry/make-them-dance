"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";

export function DanceConsent({
  disabled,
  onAgree,
  pending,
}: {
  disabled: boolean;
  onAgree: () => void;
  pending: boolean;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger
        className="w-full rounded-xl py-4 outline outline-muted-foreground enabled:cursor-pointer disabled:opacity-30"
        disabled={disabled}
      >
        {pending ? "Starting…" : "Make them dance"}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-40 bg-black/75" />
        <AlertDialog.Popup className="fixed inset-s-1/2 inset-bs-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 gap-5 overflow-auto rounded-xl border border-border bg-background p-6 text-foreground shadow-xl">
          <AlertDialog.Title className="text-xl font-semibold">
            Share this image with Gemini?
          </AlertDialog.Title>
          <AlertDialog.Description className="text-base leading-relaxed">
            If you agree, we’ll send your image to Google’s Gemini model to
            generate dance frames. Your image and the results will be public and
            can be opened from the workflow history. The site owner can delete
            your uploaded image at any time. You can’t delete it yourself from
            this app.
          </AlertDialog.Description>
          <div className="grid grid-cols-2 gap-3">
            <AlertDialog.Close className="min-h-11 cursor-pointer rounded-lg border border-muted-foreground px-3">
              Never Mind
            </AlertDialog.Close>
            <AlertDialog.Close
              className="min-h-11 cursor-pointer rounded-lg bg-primary px-3 font-semibold text-primary-foreground"
              onClick={onAgree}
            >
              I Agree
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
