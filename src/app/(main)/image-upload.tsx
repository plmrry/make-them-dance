"use client";

import Image from "next/image";
import React from "react";
import { startWorkflowAction } from "./actions";
import BlankImage from "./blank-image.png";
import { uploadImage } from "./upload-image";
import { useOriginalImageUrl } from "./use-original-image-url";

export function ImageUpload({
  params: paramsPromise,
}: {
  params?: Promise<{ etag?: string; runId?: string }>;
}) {
  const [selectedFile, setSelectedFile] = React.useState<File>();

  const params = paramsPromise ? React.use(paramsPromise) : {};

  const etag = params?.etag;
  const runId = params?.runId;

  const [isPending, startTransition] = React.useTransition();

  const originalImageUrl = useOriginalImageUrl(runId) as string;

  const imageSrc = runId
    ? originalImageUrl
    : selectedFile
      ? URL.createObjectURL(selectedFile)
      : BlankImage;

  return (
    <>
      <Image
        alt="Image of person who we will make dance."
        className="size-[90%] rounded-md object-cover [grid-area:upload]"
        fill
        loading="eager"
        src={imageSrc}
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
            setSelectedFile(file);
            currentTarget.value = "";
            const putBlobResult = await uploadImage(file);
            await startWorkflowAction(putBlobResult);
          });
        }}
        required
        type="file"
      />
    </>
  );
}
