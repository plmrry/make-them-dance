import Link from "next/link";
import React from "react";
import { Consent } from "./consent";
import { ImageInput } from "./image-input";
import { ImageUpload } from "./image-upload";

export default function UploadPage(
  props:
    | { consent?: boolean; params: Promise<{ runId?: string }> }
    | { fallback: true },
) {
  const fallback = "fallback" in props;
  return (
    <>
      <label
        className="relative grid aspect-square w-full place-items-center rounded-xl p-3 shadow-huge outline outline-muted-foreground/50 [grid-template-areas:'upload'] not-inert:cursor-pointer"
        inert={fallback}
      >
        <span className="pointer-events-none bg-transparent text-center text-7xl [grid-area:upload] motion-safe:animate-pulse motion-safe:[animation-duration:5s]">
          Upload
        </span>
        {!fallback && (
          <>
            <React.Suspense name="ImageUpload">
              <ImageUpload params={props.params} />
            </React.Suspense>
            <React.Suspense name="ImageInput">
              <ImageInput />
            </React.Suspense>
          </>
        )}
      </label>
      {fallback ? (
        <StartOverButton />
      ) : (
        <>
          <React.Suspense name="StartOverButton">
            {props.params.then((params) => (
              <StartOverButton runId={params.runId} />
            ))}
          </React.Suspense>
          <Consent open={props.consent} params={props.params} />
        </>
      )}
    </>
  );
}
export type UploadPage = typeof UploadPage;

function StartOverButton(props: { runId?: string }) {
  return (
    <Link
      className="block w-full rounded-xl py-4 text-center outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
      data-button-metric="start_over"
      href="/"
      inert={props.runId ? undefined : true}
    >
      Start over
    </Link>
  );
}
