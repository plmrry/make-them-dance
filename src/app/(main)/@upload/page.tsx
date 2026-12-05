import Link from "next/link";
import React from "react";
import { Consent } from "./consent";
import { ImageInput } from "./image-input";
import { ImageUpload } from "./image-upload";

export default function UploadPage(props: {
  consent?: boolean;
  params: Promise<{ runId?: string }>;
}) {
  const paramsPromise = props.params;
  return (
    <>
      <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 shadow-huge outline outline-muted-foreground/50 [grid-template-areas:'upload']">
        <span className="pointer-events-none bg-transparent text-center text-7xl [grid-area:upload]">
          Upload
        </span>
        <React.Suspense name="ImageUpload">
          <ImageUpload params={paramsPromise} />
        </React.Suspense>
        <React.Suspense name="ImageInput">
          <ImageInput />
        </React.Suspense>
      </label>
      <React.Suspense name="StartOverButton">
        {paramsPromise.then((params) => (
          <Link
            className="block w-full rounded-xl py-4 text-center outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
            href="/"
            inert={params.runId ? undefined : true}
          >
            Start over
          </Link>
        ))}
      </React.Suspense>
      <Consent open={props.consent} params={paramsPromise} />
    </>
  );
}
export type UploadPage = typeof UploadPage;
