"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import React from "react";
import { startWorkflowAction } from "./actions";
import BlankImage from "./blank-image.png";
import { uploadImage } from "./upload-image";
import { useOriginalImageUrl } from "./use-original-image-url";

export function ImageUpload() {
  const [selectedFile, setSelectedFile] = React.useState<File>();

  const params = useParams<{ runId?: string }>();

  const runId = params.runId;

  const [isPending, startTransition] = React.useTransition();

  const originalImageUrl = useOriginalImageUrl(params.runId);

  const previewFile = params.runId ? undefined : selectedFile;

  const imageSrc = previewFile
    ? URL.createObjectURL(previewFile)
    : originalImageUrl;

  return (
    <>
      <Image
        alt={previewFile ? "Selected image" : "Original image"}
        className="size-[90%] rounded-md object-cover [grid-area:upload]"
        fill
        loading="eager"
        src={imageSrc ?? BlankImage}
        unoptimized
      />
      <input
        accept="image/*"
        className="text-transparent [grid-area:upload]"
        disabled={Boolean(runId) || isPending}
        name="image"
        onChange={(event) => {
          const currentTarget = event.currentTarget;
          const file = currentTarget?.files?.[0];
          if (!file) return;
          startTransition(async () => {
            const { url } = await uploadImage(file);
            console.debug("Uploaded image:", url);
            setSelectedFile(file);
            currentTarget.value = "";
            await startWorkflowAction(url);
          });
        }}
        required
        type="file"
      />
    </>
  );
}
