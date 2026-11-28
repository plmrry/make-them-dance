"use client";

import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { startWorkflowAction } from "./actions";
import { uploadImage } from "./upload-image";

export function ImageUpload() {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [selectedFile, setSelectedFile] = React.useState<File | undefined>(
    undefined,
  );

  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        if (!selectedFile?.size || isPending) return;

        startTransition(async () => {
          const { etag, url } = await uploadImage(selectedFile);
          const runId = await startWorkflowAction(url);
          const unquotedEtag = etag.replace(/^"|"$/g, "");
          router.replace(`/image/${unquotedEtag}/run/${runId}`);
        });
      }}
    >
      <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 outline outline-muted-foreground/50 [grid-template-areas:'upload']">
        {selectedFile ? (
          <Image
            alt="Selected image"
            className="size-[90%] rounded-md object-cover [grid-area:upload]"
            fill
            src={URL.createObjectURL(selectedFile)}
          />
        ) : (
          <span className="pointer-events-none text-center text-7xl [grid-area:upload]">
            Upload
          </span>
        )}
        <input
          accept="image/*"
          className="text-transparent [grid-area:upload]"
          disabled={isPending}
          name="image"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            setSelectedFile(file);
          }}
          required
          type="file"
        />
      </label>
      <button
        className="w-full cursor-pointer rounded-xl py-4 outline outline-muted-foreground disabled:opacity-30"
        disabled={!selectedFile?.size || isPending}
        type="submit"
      >
        {isPending ? "Starting…" : "Make them dance"}
      </button>
    </form>
  );
}
