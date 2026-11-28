import React from "react";
import { DanceResults } from "./dance-results";
import { debug } from "./debug";
import { ImageUploadResults } from "./image-upload";
import { PastRunList } from "./past-run-list";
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

export async function Main(props: { runId?: string }) {
  debug("Rendering Main with runId:", props.runId);

  return (
    <>
      <ImageUploadResults isHome={!props.runId}>
        <div>
          <span>Workflow Run ID: </span>
          {props.runId ?? (
            <span className="text-muted-foreground">Pending</span>
          )}
        </div>
        <div className="grid w-full grid-cols-1 gap-4">
          <h2 className="text-center text-3xl font-semibold">Workflow</h2>
          <WorkflowLogs runId={props.runId} />
        </div>
        <DanceResults runId={props.runId} />
      </ImageUploadResults>
      <section
        aria-labelledby="past-runs-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2
          className="text-center text-3xl font-semibold"
          id="past-runs-heading"
        >
          Past Runs
        </h2>
        <React.Suspense
          fallback={
            <p className="text-center text-muted-foreground">
              Loading past runs…
            </p>
          }
        >
          <PastRunList currentRunId={props.runId} />
        </React.Suspense>
      </section>
    </>
  );
}
