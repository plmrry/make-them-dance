"use client";

import { Dialog } from "@base-ui/react/dialog";
import Image from "next/image";

export function GalleryGifDialog(props: { gifUrl: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Open dance GIF"
        className="block aspect-square w-full cursor-pointer"
      >
        <Image
          alt=""
          className="size-full object-cover"
          height={720}
          src={props.gifUrl}
          unoptimized
          width={720}
        />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Popup className="fixed inset-0 z-50 m-auto size-[min(90dvw,90dvh,45rem)] overflow-hidden rounded-lg bg-background shadow-xl">
          <Dialog.Title className="sr-only">Dance GIF</Dialog.Title>
          <Image
            alt="Generated dance"
            className="size-full object-contain"
            height={720}
            src={props.gifUrl}
            unoptimized
            width={720}
          />
          <Dialog.Close className="sr-only">Close</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export type GalleryGifDialog = typeof GalleryGifDialog;
