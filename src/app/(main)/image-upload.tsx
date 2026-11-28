"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { startWorkflowAction } from "./actions";
import { uploadImage } from "./upload-image";

function createOriginalImageSource(runId?: string) {
  let url: string | undefined;

  return {
    getSnapshot: () => url,
    subscribe(onChange: () => void) {
      if (!runId) return () => {};

      const events = new EventSource(
        `/api/original-image/${encodeURIComponent(runId)}`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        url = JSON.parse(event.data);
        events.close();
        onChange();
      });
      events.addEventListener("done", () => events.close());

      return () => events.close();
    },
  };
}

export function ImageUpload() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ etag?: string; runId?: string }>();
  const hasRouteParams = Boolean(params.etag || params.runId);
  const hasParams = hasRouteParams || searchParams.size > 0;
  const formRef = React.useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = React.useTransition();
  const [selectedFile, setSelectedFile] = React.useState<File | undefined>(
    undefined,
  );
  const originalImageRunId = selectedFile ? undefined : params.runId;
  const originalImageSource = React.useMemo(
    () => createOriginalImageSource(originalImageRunId),
    [originalImageRunId],
  );
  const originalImageUrl = React.useSyncExternalStore(
    originalImageSource.subscribe,
    originalImageSource.getSnapshot,
    () => undefined,
  );
  const imageSrc = selectedFile
    ? URL.createObjectURL(selectedFile)
    : originalImageUrl;

  return (
    <div className="w-full space-y-8">
      <form
        className="space-y-8 inert:opacity-50"
        inert={hasParams}
        onSubmit={(event) => {
          event.preventDefault();
          if (hasParams || !selectedFile?.size || isPending) return;

          startTransition(async () => {
            const { etag, url } = await uploadImage(selectedFile);
            const runId = await startWorkflowAction(url);
            const unquotedEtag = etag.replace(/^"|"$/g, "");
            router.replace(`/image/${unquotedEtag}/run/${runId}`);
          });
        }}
        ref={formRef}
      >
        <label
          className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 outline outline-muted-foreground/50 [grid-template-areas:'upload'] data-empty:shadow-huge"
          data-empty={(!imageSrc && !hasRouteParams) || undefined}
        >
          {imageSrc ? (
            <Image
              alt={selectedFile ? "Selected image" : "Original image"}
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
              const file = event.currentTarget.files?.[0];
              if (!file) return;
              setSelectedFile(file);
            }}
            required
            type="file"
          />
        </label>
        <button
          className="w-full rounded-xl py-4 outline outline-muted-foreground enabled:cursor-pointer disabled:opacity-30"
          disabled={!selectedFile?.size || isPending}
          type="submit"
        >
          {isPending ? "Starting…" : "Make them dance"}
        </button>
      </form>
      <Link
        className="block w-full cursor-pointer rounded-xl py-4 text-center outline outline-muted-foreground inert:opacity-30"
        href="/"
        inert={!hasRouteParams}
        onNavigate={() => {
          formRef.current?.reset();
          setSelectedFile(undefined);
        }}
      >
        Start over
      </Link>
    </div>
  );
}
