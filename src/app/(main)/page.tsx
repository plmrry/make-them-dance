import React from "react";
import { Admin } from "./admin";
import { DanceResults } from "./dance-results";
import {
  ImageUpload,
  ImageUploadProvider,
  ImageUploadResults,
} from "./image-upload";
import { WorkflowLogs } from "./workflow-logs";

export default function Page(props: PageProps<"/" | "/run/[runId]">) {
  return (
    <React.Suspense name="Main">
      {props.params.then((params: { runId?: string }) => (
        <ImageUploadProvider>
          <React.Suspense name="ImageUpload">
            <ImageUpload key={params.runId ? "run" : "home"} />
          </React.Suspense>
          <ImageUploadResults isHome={!params.runId}>
            <div className="grid w-full grid-cols-1 gap-4">
              <h2 className="text-center text-3xl font-semibold">Logs</h2>
              <WorkflowLogs runId={params.runId} />
            </div>
            <DanceResults runId={params.runId} />
          </ImageUploadResults>
          <React.Suspense fallback={<Admin fallback />} name="Admin">
            <Admin runId={params.runId} />
          </React.Suspense>
        </ImageUploadProvider>
      ))}
    </React.Suspense>
  );
}
export type Page = typeof Page;
