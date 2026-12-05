"use client";

import { uploadPresigned } from "@vercel/blob/client";
import React from "react";
import { prepareImageUploadAction, startWorkflowAction } from "./actions";

async function uploadImage(image: File) {
  const pathname = await prepareImageUploadAction();
  await uploadPresigned(pathname, image, {
    access: "private",
    contentType: image.type,
    handleUploadUrl: "/image/upload",
  });
  return pathname;
}

export function ImageInput() {
  return (
    <input
      accept="image/*"
      className="text-transparent [grid-area:upload]"
      name="image"
      onChange={(event) => {
        const currentTarget = event.currentTarget;
        const file = currentTarget?.files?.[0];
        if (!file) return;
        React.startTransition(async () => {
          currentTarget.value = "";
          const pathname = await uploadImage(file);
          await startWorkflowAction(pathname);
        });
      }}
      onClick={() => {
        navigator.sendBeacon("/image/upload-click");
      }}
      required
      type="file"
    />
  );
}
export type ImageInput = typeof ImageInput;
