import React from "react";
import { DanceResultFrames } from "./dance-result-frames";
import { DanceResultOutput } from "./dance-result-output";

export default async function Page(
  props: PageProps<"/" | "/run/[runId]" | "/run/[runId]/consent">,
) {
  const paramsPromise = props.params;
  return (
    <>
      <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
        <React.Suspense name="DanceResultFrames">
          {paramsPromise.then((params: { runId?: string }) => (
            <DanceResultFrames runId={params.runId} />
          ))}
        </React.Suspense>
        <React.Suspense name="DanceResultOutput">
          {paramsPromise.then((params: { runId?: string }) => (
            <DanceResultOutput runId={params.runId} />
          ))}
        </React.Suspense>
      </div>
    </>
  );
}
export type Page = typeof Page;
