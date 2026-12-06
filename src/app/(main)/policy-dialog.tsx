"use client";

import type React from "react";
import { Dialog } from "@base-ui/react/dialog";

export function PolicyDialog(props: {
  children: React.ReactNode;
  href: "/privacy-policy.md" | "/terms-of-use.md";
  title: string;
}) {
  const policy =
    props.href === "/privacy-policy.md" ? "privacy_policy" : "terms_of_use";

  return (
    <Dialog.Root>
      <Dialog.Trigger
        className="underline underline-offset-2 hover:text-foreground"
        data-button-metric={`${policy}_open`}
        nativeButton={false}
        onClick={(event) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            event.preventBaseUIHandler();
            return;
          }
          event.preventDefault();
        }}
        render={<a href={props.href} />}
        role="link"
      >
        {props.title}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Popup className="fixed inset-0 z-50 m-auto flex h-fit max-h-[90dvh] w-[min(90dvw,40rem)] flex-col overflow-hidden rounded-lg border border-muted-foreground/50 bg-background text-foreground shadow-xl">
          <header className="flex shrink-0 items-center justify-between gap-4 border-be border-muted-foreground/50 px-5 py-3">
            <Dialog.Title className="text-xl font-semibold">
              {props.title}
            </Dialog.Title>
            <Dialog.Close
              className="cursor-pointer rounded-md border border-muted-foreground/50 px-3 py-1 text-sm"
              data-button-metric={`${policy}_close`}
            >
              Close
            </Dialog.Close>
          </header>
          <div
            aria-label={props.title}
            className="min-h-0 overflow-y-auto overscroll-contain p-5 text-start text-sm leading-relaxed [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mbs-5 [&_h2]:mbe-1 [&_h2]:text-base [&_h2]:font-semibold [&_p+p]:mbs-3"
            role="region"
            tabIndex={0}
          >
            {props.children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export type PolicyDialog = typeof PolicyDialog;
