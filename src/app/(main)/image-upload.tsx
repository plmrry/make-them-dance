"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import React from "react";
import { startWorkflowAction } from "./actions";
import BlankImage from "./blank-image.png";
import { DanceConsent } from "./dance-consent";
import { uploadImage } from "./upload-image";
import { useOriginalImageUrl } from "./use-original-image-url";

export function ImageUpload() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = React.useState<File>();
  const [consentOpen, setConsentOpen] = React.useState(false);
  const params = useParams<{ runId?: string }>();
  const [runId, setRunId] = React.useState(params.runId);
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
      <span
        className="pointer-events-none text-center text-7xl [grid-area:upload]"
        hidden={Boolean(imageSrc)}
      >
        Upload
      </span>
      <input
        accept="image/*"
        className="text-transparent [grid-area:upload]"
        disabled={Boolean(runId)}
        name="image"
        onChange={(event) => {
          const file = event.currentTarget?.files?.[0];
          if (!file) return;
          startTransition(async () => {
            const { url } = await uploadImage(file);
            const runId = await startWorkflowAction(url);
            setRunId(runId);
            setConsentOpen(true);
          });
        }}
        required
        type="file"
      />
      <DanceConsent
        onOpenChange={(open, details) => {
          const target = details.event.target as HTMLButtonElement;
          const didAgree = "agree" in (target?.dataset ?? {});
          if (!didAgree) {
            startTransition(() => {
              setConsentOpen(open);
              setSelectedFile(undefined);
            });
          } else {
            startTransition(() => {
              setConsentOpen(open);
              router.push(`/run/${runId}`, {
                scroll: false,
              });
            });
          }
        }}
        open={consentOpen && Boolean(runId) && !isPending}
      />
    </>
  );
}

// export function ImageUploadOld() {
//   const router = useRouter();
//   const searchParams = useSearchParams();
//   const params = useParams<{ runId?: string }>();
//   const hasRouteParams = Boolean(params.runId);
//   const hasParams = hasRouteParams || searchParams.size > 0;
//   const [isPending, startTransition] = React.useTransition();
//   const { selectedFile, setSelectedFile } = useImageUpload();
//   const previewFile = params.runId ? undefined : selectedFile;
//   const originalImageUrl = useOriginalImageUrl(params.runId);
//   const imageSrc = previewFile
//     ? URL.createObjectURL(previewFile)
//     : originalImageUrl;

//   return (
//     <>
//       <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 shadow-huge outline outline-muted-foreground/50 [grid-template-areas:'upload']">
//         {imageSrc ? (
//           <Image
//             alt={previewFile ? "Selected image" : "Original image"}
//             className="size-[90%] rounded-md object-cover [grid-area:upload]"
//             fill
//             loading="eager"
//             src={imageSrc}
//             unoptimized
//           />
//         ) : (
//           <span className="pointer-events-none text-center text-7xl [grid-area:upload]">
//             Upload
//           </span>
//         )}
//         <input
//           accept="image/*"
//           className="text-transparent [grid-area:upload]"
//           disabled={isPending}
//           name="image"
//           onChange={(event) => {
//             setSelectedFile(event.currentTarget.files?.[0]);
//           }}
//           required
//           type="file"
//         />
//       </label>
//       <DanceConsent
//         onAgree={() => {
//           if (hasParams || !selectedFile?.size || isPending) return;

//           startTransition(async () => {
//             const { url } = await uploadImage(selectedFile);
//             const runId = await startWorkflowAction(url);
//             router.replace(`/run/${encodeURIComponent(runId)}`);
//           });
//         }}
//       />
//     </>
//   );
// }
