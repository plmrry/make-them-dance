import React from "react";
import { Admin } from "./admin";
import { DanceResults } from "./dance-results";
import { ImageUploadResults } from "./image-upload";
import { WorkflowLogs } from "./workflow-logs";

export default function Page(props: PageProps<"/" | "/run/[runId]">) {
  return (
    <React.Suspense name="Main">
      {props.params.then((params: { runId?: string }) => (
        <Main runId={params.runId} />
      ))}
    </React.Suspense>
  );
}
export type Page = typeof Page;

export async function Main(props: { runId?: string }) {
  return (
    <>
      <ImageUploadResults isHome={!props.runId}>
        <div className="grid w-full grid-cols-1 gap-4">
          <h2 className="text-center text-3xl font-semibold">Workflow</h2>
          <WorkflowLogs runId={props.runId} />
        </div>
        <DanceResults runId={props.runId} />
      </ImageUploadResults>
      <React.Suspense fallback={<Admin fallback />} name="Admin">
        <Admin runId={props.runId} />
      </React.Suspense>
    </>
  );
}
export type Main = typeof Main;
