"use client";

import { uploadPresigned } from "@vercel/blob/client";
import React from "react";
import { prepareImageUploadAction, startWorkflowAction } from "./actions";

async function prepareImageForUpload(file: File) {
  const isHeic = file.type.startsWith("image/")
    ? /^image\/hei[cf](?:-sequence)?$/.test(file.type)
    : /\.hei[cf]$/i.test(file.name);
  if (!isHeic) return file;

  const { heicTo } = await import("heic-to");
  return heicTo({ blob: file, quality: 0.92, type: "image/jpeg" });
}

async function uploadImage(image: Blob) {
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
      accept="image/*,.heic,.heif"
      className="text-transparent [grid-area:upload]"
      name="image"
      onChange={(event) => {
        const currentTarget = event.currentTarget;
        const file = currentTarget?.files?.[0];
        if (!file) return;
        React.startTransition(async () => {
          currentTarget.value = "";
          currentTarget.setCustomValidity("");
          let image: Blob;
          try {
            image = await prepareImageForUpload(file);
          } catch {
            currentTarget.setCustomValidity(
              "Could not read this HEIC photo. Try another photo or export it as a JPEG.",
            );
            currentTarget.reportValidity();
            return;
          }
          const pathname = await uploadImage(image);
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
