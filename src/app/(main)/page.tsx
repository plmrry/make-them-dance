import React from "react";
import { Admin } from "./admin";
import { Consent } from "./consent";
import { DanceResults } from "./dance-results";
import { ImageUpload } from "./image-upload";
import { ImageUploadClient } from "./image-upload-client";
import { StartOverButton } from "./start-over-button";
import { WorkflowLogs } from "./workflow-logs";

export default async function Page(
  props: PageProps<"/" | "/image/[imageId]/run/[runId]">,
) {
  const paramsPromise = props.params;
  return (
    <>
      <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 shadow-huge outline outline-muted-foreground/50 [grid-template-areas:'upload']">
        <span className="pointer-events-none bg-transparent text-center text-7xl [grid-area:upload]">
          Upload
        </span>
        <React.Suspense name="ImageUploadClient">
          <ImageUpload params={paramsPromise} />
        </React.Suspense>
      </label>
      <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 shadow-huge outline outline-muted-foreground/50 [grid-template-areas:'upload']">
        <span className="pointer-events-none bg-transparent text-center text-7xl [grid-area:upload]">
          Upload
        </span>
        <React.Suspense name="ImageUploadClient">
          <ImageUploadClient />
        </React.Suspense>
      </label>
      <React.Suspense name="StartOverButton">
        <StartOverButton />
      </React.Suspense>
      <React.Suspense name="Consent">
        {paramsPromise.then((params: { imageId?: string; runId?: string }) => (
          <Consent imageId={params.imageId} runId={params.runId} />
        ))}
      </React.Suspense>
      <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
        <React.Suspense name="Main">
          {paramsPromise.then((params: { runId?: string }) => (
            <>
              <div className="grid w-full grid-cols-1 gap-4">
                <h2 className="text-center text-3xl font-semibold">Logs</h2>
                <WorkflowLogs runId={params.runId} />
              </div>
              <DanceResults runId={params.runId} />
            </>
          ))}
        </React.Suspense>
      </div>
      <React.Suspense fallback={<Admin fallback />} name="Admin">
        {paramsPromise.then((params: { runId?: string }) => {
          return <Admin runId={params?.runId} />;
        })}
      </React.Suspense>
    </>
  );
}
export type Page = typeof Page;
