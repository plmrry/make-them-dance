import React from "react";
import { Gallery } from "../gallery";
import { DanceResultFrames } from "./dance-result-frames";
import { DanceResultOutput } from "./dance-result-output";
import { DeleteYourData, SubmitToGallery } from "./delete-your-data";

export default function OutputPage(
  props: { fallback: true } | { params: Promise<{ runId?: string }> },
) {
  return (
    <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
      {"fallback" in props ? (
        <>
          <FramesContent fallback />
          <OutputContent fallback />
        </>
      ) : (
        <>
          <React.Suspense
            fallback={<FramesContent fallback />}
            name="DanceResultFrames"
          >
            <FramesContent params={props.params} />
          </React.Suspense>
          <React.Suspense
            fallback={<OutputContent fallback />}
            name="DanceResultOutput"
          >
            <OutputContent params={props.params} />
          </React.Suspense>
        </>
      )}
      <Gallery heading="Gallery" publicGallery />
      <Gallery legacyGalleryDateCutoff="2026-12-03" />
    </div>
  );
}
export type OutputPage = typeof OutputPage;

async function FramesContent(
  props: { fallback: true } | { params: Promise<{ runId?: string }> },
) {
  if ("fallback" in props) return <DanceResultFrames />;

  const { runId } = await props.params;
  return <DanceResultFrames key={runId} runId={runId} />;
}

async function OutputContent(
  props: { fallback: true } | { params: Promise<{ runId?: string }> },
) {
  const runId = "fallback" in props ? undefined : (await props.params).runId;
  return (
    <React.Fragment key={runId}>
      <DanceResultOutput runId={runId} />
      <DeleteYourData runId={runId} />
      <SubmitToGallery runId={runId} />
    </React.Fragment>
  );
}
