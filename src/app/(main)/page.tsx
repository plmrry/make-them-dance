import React from "react";
import { debug } from "./debug";
import { FrameGrid } from "./frame-grid";
import { WorkflowLogs } from "./workflow-logs";

export default function Page(
  props: PageProps<"/" | "/image/[etag]" | "/image/[etag]/run/[runId]">,
) {
  return (
    <React.Suspense name="Main">
      {props.params.then((params: { etag?: string; runId?: string }) => (
        <Main etag={params.etag} runId={params.runId} />
      ))}
    </React.Suspense>
  );
}

export async function Main(props: { etag?: string; runId?: string }) {
  debug("Rendering Main with runId:", props.runId);
  debug("Rendering Main with etag:", props.etag);

  return (
    <>
      <div>
        <span>ETag: </span>
        {props.etag ?? (
          <span className="text-muted-foreground">Pending</span>
        )}
      </div>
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
      <section
        aria-labelledby="frames-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2 className="text-center text-3xl font-semibold" id="frames-heading">
          Frames
        </h2>
        <FrameGrid runId={props.runId} />
      </section>
      <section
        aria-labelledby="output-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2 className="text-center text-3xl font-semibold" id="output-heading">
          Output
        </h2>
        <div
          aria-label="Empty output preview"
          className="aspect-square border border-muted-foreground/50"
          role="img"
        />
      </section>
    </>
  );
}
