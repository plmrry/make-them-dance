import Link from "next/dist/client/link";
import React from "react";
import { Consent } from "./consent";
import { DanceResultFrames } from "./dance-result-frames";
import { DanceResultOutput } from "./dance-result-output";
import { ImageInput } from "./image-input";
import { ImageUpload } from "./image-upload";
import { WorkflowLogs } from "./workflow-logs";

export default async function Page(
  props: {
    consent?: boolean;
  } & PageProps<"/" | "/run/[runId]" | "/run/[runId]/consent">,
) {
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
        {paramsPromise.then((params: { runId?: string }) => (
          <Link
            className="block w-full rounded-xl py-4 text-center outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
            href="/"
            inert={params?.runId ? undefined : true}
          >
            Start over
          </Link>
        ))}
      </React.Suspense>
      <Consent open={props.consent} params={paramsPromise} />
      <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
        <React.Suspense name="WorkflowLogs">
          {paramsPromise.then((params: { runId?: string }) => (
            <div className="grid w-full grid-cols-1 gap-4">
              <h2 className="text-center text-3xl font-semibold">Logs</h2>
              <WorkflowLogs key={params.runId} runId={params.runId} />
            </div>
          ))}
        </React.Suspense>
      </div>
      <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
        <React.Suspense name="DanceResults">
          {paramsPromise.then((params: { runId?: string }) => (
            <React.Fragment key={params.runId}>
              <DanceResultFrames runId={params.runId} />
            </React.Fragment>
          ))}
        </React.Suspense>
      </div>
      <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
        <React.Suspense name="DanceResults">
          {paramsPromise.then((params: { runId?: string }) => (
            <React.Fragment key={params.runId}>
              <DanceResultOutput runId={params.runId} />
            </React.Fragment>
          ))}
        </React.Suspense>
      </div>
    </>
  );
}
export type Page = typeof Page;
