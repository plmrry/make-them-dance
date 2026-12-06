import { AlertDialog } from "@base-ui/react/alert-dialog";
import { connection } from "next/server";
import React from "react";
import { cancelWorkflowAction, continueWorkflowAction } from "./actions";

const consentText = `If you agree, we'll send your image to Google's Gemini model to generate dance frames. Your image data can be deleted after the image generation workflow is complete.`;

export async function Consent(props: {
  open?: boolean;
  params: Promise<{ runId?: string }>;
}) {
  return (
    <React.Suspense name="ConsentDialog">
      <ConsentDialog open={props.open} params={props.params} />
    </React.Suspense>
  );
}
export type Consent = typeof Consent;

async function ConsentDialog(props: {
  open?: boolean;
  params: Promise<{ runId?: string }>;
}) {
  await connection();

  const params = await props.params;

  const runId = params.runId;

  return (
    <>
      <AlertDialog.Root open={props.open}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-40 bg-black/75" />
          <AlertDialog.Popup className="fixed inset-s-1/2 inset-bs-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-1/2 gap-5 overflow-auto rounded-xl border border-border bg-background p-6 text-foreground shadow-xl">
            <AlertDialog.Title className="text-xl font-semibold">
              Share this image with Google Gemini?
            </AlertDialog.Title>
            <AlertDialog.Description className="text-base leading-relaxed">
              {consentText}
            </AlertDialog.Description>
            <div className="grid grid-cols-2 gap-3">
              <AlertDialog.Close
                className="min-h-11 cursor-pointer rounded-lg border border-muted-foreground px-3"
                data-button-metric="consent_decline"
                onClick={async () => {
                  "use server";
                  await cancelWorkflowAction(runId);
                }}
              >
                Never Mind
              </AlertDialog.Close>
              <AlertDialog.Close
                className="min-h-11 cursor-pointer rounded-lg bg-primary px-3 font-semibold text-primary-foreground"
                data-button-metric="consent_accept"
                onClick={async () => {
                  "use server";
                  await continueWorkflowAction(runId);
                }}
              >
                I Agree
              </AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
