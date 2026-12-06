"use client";

import { Dialog } from "@base-ui/react/dialog";
import Image from "next/image";
import React from "react";
import { DeleteYourData } from "./@output/delete-your-data";
import { GalleryThumbnail } from "./gallery-thumbnail";

export function GalleryGifDialog(props: { gifUrl: string; runId?: string }) {
  const [open, setOpen] = React.useState(false);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const dialogId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "_");
  const transitionName = props.runId
    ? `gallery-gif-${props.runId}-${dialogId}`
    : `gallery-gif-${dialogId}`;
  const thumbnail = <GalleryThumbnail alt="" gifUrl={props.gifUrl} />;

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        React.startTransition(() => setOpen(nextOpen));
      }}
      open={open}
    >
      <Dialog.Trigger
        aria-label="Open dance GIF"
        className="block aspect-square w-full cursor-pointer border border-muted-foreground/50"
        data-button-metric="gallery_open"
      >
        {open ? (
          thumbnail
        ) : (
          <React.ViewTransition name={transitionName}>
            {thumbnail}
          </React.ViewTransition>
        )}
      </Dialog.Trigger>
      <Dialog.Portal keepMounted>
        <Dialog.Backdrop
          className="fixed inset-0 z-50 bg-black/60"
          hidden={!open}
        />
        {open && (
          <Dialog.Popup
            className="fixed inset-0 z-50 m-auto grid h-fit max-h-[90dvh] w-[min(90dvw,40rem)] grid-cols-1 gap-4 overflow-y-auto rounded-lg border border-muted-foreground/50 bg-background p-3 text-foreground shadow-xl"
            hidden={false}
            initialFocus={popupRef}
            ref={popupRef}
          >
            <Dialog.Title className="sr-only">Dance GIF</Dialog.Title>
            <div className="aspect-square w-full">
              <React.ViewTransition name={transitionName}>
                <Image
                  alt="Generated dance"
                  className="size-full object-contain"
                  height={720}
                  src={props.gifUrl}
                  unoptimized
                  width={720}
                />
              </React.ViewTransition>
            </div>
            {props.runId && <DeleteYourData runId={props.runId} />}
            <Dialog.Close
              className="sr-only"
              data-button-metric="gallery_close"
            >
              Close
            </Dialog.Close>
          </Dialog.Popup>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export type GalleryGifDialog = typeof GalleryGifDialog;
