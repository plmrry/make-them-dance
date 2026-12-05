"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import React from "react";
import { startWorkflowAction } from "./actions";
import { DanceConsent } from "./dance-consent";
import { uploadImage } from "./upload-image";
import { useOriginalImageUrl } from "./use-original-image-url";

export const ImageUploadContext = React.createContext<{
  selectedFile: File | undefined;
  setSelectedFile: (file: File | undefined) => void;
} | null>(null);

export function ImageUploadProvider(props: { children: React.ReactNode }) {
  const [selectedFile, setSelectedFile] = React.useState<File>();
  return (
    <ImageUploadContext value={{ selectedFile, setSelectedFile }}>
      {props.children}
    </ImageUploadContext>
  );
}

function useImageUpload() {
  const upload = React.use(ImageUploadContext);
  if (!upload) throw new Error("ImageUploadLayout is missing.");
  return upload;
}

export function ImageUploadResults(props: {
  children: React.ReactNode;
  isHome: boolean;
}) {
  const { selectedFile } = useImageUpload();

  return (
    <div
      className="grid w-full justify-items-center gap-y-10 inert:opacity-50"
      inert={props.isHome && !selectedFile?.size}
    >
      {props.children}
    </div>
  );
}

export function ImageUpload() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ runId?: string }>();
  const hasRouteParams = Boolean(params.runId);
  const hasParams = hasRouteParams || searchParams.size > 0;
  const [isPending, startTransition] = React.useTransition();
  const { selectedFile, setSelectedFile } = useImageUpload();
  const previewFile = params.runId ? undefined : selectedFile;
  const originalImageUrl = useOriginalImageUrl(params.runId);
  const imageSrc = previewFile
    ? URL.createObjectURL(previewFile)
    : originalImageUrl;

  return (
    <>
      <label
        className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 outline outline-muted-foreground/50 [grid-template-areas:'upload'] data-empty:shadow-huge"
        data-empty={(!imageSrc && !hasRouteParams) || undefined}
      >
        {imageSrc ? (
          <Image
            alt={previewFile ? "Selected image" : "Original image"}
            className="size-[90%] rounded-md object-cover [grid-area:upload]"
            fill
            loading="eager"
            src={imageSrc}
            unoptimized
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
            setSelectedFile(event.currentTarget.files?.[0]);
          }}
          required
          type="file"
        />
      </label>
      <DanceConsent
        disabled={hasParams || !selectedFile?.size || isPending}
        onAgree={() => {
          if (hasParams || !selectedFile?.size || isPending) return;

          startTransition(async () => {
            const { url } = await uploadImage(selectedFile);
            const runId = await startWorkflowAction(url);
            router.replace(`/run/${encodeURIComponent(runId)}`);
          });
        }}
        pending={isPending}
      />
      <Link
        className="block w-full rounded-xl py-4 text-center outline outline-muted-foreground not-inert:cursor-pointer inert:not-data-empty:opacity-30 inert:data-empty:opacity-50"
        data-empty={(!hasRouteParams && !selectedFile?.size) || undefined}
        href="/"
        inert={!hasRouteParams}
      >
        Start over
      </Link>
    </>
  );
}
