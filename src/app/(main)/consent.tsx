import { AlertDialog } from "@base-ui/react/alert-dialog";
import { connection } from "next/server";
import React from "react";
import { resumeHook } from "workflow/api";
import { getWorld } from "workflow/runtime";
import { cancelWorkflowAction } from "./actions";

const consentText = `If you agree, we'll send your image to Google's Gemini model to generate dance frames. Your image data can be deleted after the image generation workflow is complete.`;

export async function Consent(props: { runId?: string }) {
  await connection();

  const runId = props.runId;

  const run = runId
    ? await (await getWorld()).runs.get(runId, { resolveData: "none" })
    : undefined;

  const imageUrl = run?.attributes?.imageUrl;

  return (
    <>
      <pre>{runId}</pre>
      <pre>{imageUrl}</pre>
      <button
        onClick={async () => {
          "use server";
          await resumeHook(`dance-image-${imageUrl}`, { flarm: "adfStart" });
          console.debug("Resume hook", runId);
        }}
      >
        Start
      </button>
      {/* <DanceConsent
        // onOpenChange={(open, details) => {
        //   if (open) return;
        //   const target = details.event.target as HTMLButtonElement;
        //   const didAgree = target?.dataset?.agree ? true : false;

        //   startTransition(async () => {
        //     if (!didAgree) {
        //       await cancelWorkflowAction(runId);
        //     } else {
        //     }
        //   });
        // }}
        open={Boolean(runId)}
      /> */}
    </>
  );
}

export function DanceConsent(props: {
  onOpenChange?: React.ComponentProps<typeof AlertDialog.Root>["onOpenChange"];
  open?: boolean;
}) {
  return (
    <AlertDialog.Root onOpenChange={props.onOpenChange} open={props.open}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-40 bg-black/75" />
        <AlertDialog.Popup className="fixed inset-s-1/2 inset-bs-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 gap-5 overflow-auto rounded-xl border border-border bg-background p-6 text-foreground shadow-xl">
          <AlertDialog.Title className="text-xl font-semibold">
            Share this image with Gemini?
          </AlertDialog.Title>
          <AlertDialog.Description className="text-base leading-relaxed">
            {consentText}
          </AlertDialog.Description>
          <div className="grid grid-cols-2 gap-3">
            <AlertDialog.Close className="min-h-11 cursor-pointer rounded-lg border border-muted-foreground px-3">
              Never Mind
            </AlertDialog.Close>
            <AlertDialog.Close
              className="min-h-11 cursor-pointer rounded-lg bg-primary px-3 font-semibold text-primary-foreground"
              data-agree
            >
              I Agree
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
export type DanceConsent = typeof DanceConsent;
