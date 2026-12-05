"use client";

import { uploadPresigned } from "@vercel/blob/client";
import React from "react";
import { startWorkflowAction } from "./actions";

export async function uploadImage(image: File) {
  return uploadPresigned(image.name, image, {
    access: "public",
    contentType: image.type,
    handleUploadUrl: "/image/upload",
  });
}
export type uploadImage = typeof uploadImage;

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
          const putBlobResult = await uploadImage(file);
          await startWorkflowAction(putBlobResult);
        });
      }}
      required
      type="file"
    />
  );
}
export type ImageInput = typeof ImageInput;
