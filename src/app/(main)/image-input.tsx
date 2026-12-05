"use client";

import React from "react";
import { startWorkflowAction } from "./actions";
import { uploadImage } from "./upload-image";

export function ImageUploadClient() {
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
export type ImageUploadClient = typeof ImageUploadClient;
