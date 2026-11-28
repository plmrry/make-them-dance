import React from "react";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getRun } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { DanceResults } from "./dance-results";
import { debug } from "./debug";
import { deleteRunData } from "./delete-run-data";
import { DeleteWorkflow } from "./delete-workflow";
import { ImageUploadResults } from "./image-upload";
import { PastRunList } from "./past-run-list";
import { makeThemDanceWorkflow } from "./workflow";
import { WorkflowLogs } from "./workflow-logs";

function canDeleteLocalRuns() {
  const world = process.env.WORKFLOW_TARGET_WORLD;
  return (
    process.env.NODE_ENV === "development" &&
    !process.env.VERCEL_DEPLOYMENT_ID &&
    (!world || world === "local")
  );
}

async function deleteWorkflowAction(runId: string) {
  "use server";
  if (!canDeleteLocalRuns())
    return "Workflow deletion is only available locally.";

  try {
    const run = getRun(runId);
    const { workflowId } = makeThemDanceWorkflow as {
      workflowId: string;
    } & typeof makeThemDanceWorkflow;
    if ((await run.workflowName) !== workflowId)
      return "Workflow run not found.";

    const result = await run.delete();
    switch (result.outcome) {
      case "already_deleted":
      case "deleted":
      case "not_created":
        break;
      case "failed":
        debug("Workflow deletion failed", runId, result);
        return "Could not delete the workflow.";
      case "not_found":
        return "Workflow run not found.";
      case "skipped":
        return "Wait for this workflow to finish before deleting it.";
    }
  } catch (error) {
    if (WorkflowRunNotFoundError.is(error)) return "Workflow run not found.";
    debug("Workflow deletion failed", runId, error);
    return "Could not delete the workflow.";
  }

  revalidatePath("/");
  redirect("/", RedirectType.replace);
}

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
      <DeleteWorkflow
        deleteDataAction={
          props.runId ? deleteRunData.bind(null, props.runId) : undefined
        }
        deleteAction={
          props.runId && canDeleteLocalRuns()
            ? deleteWorkflowAction.bind(null, props.runId)
            : undefined
        }
        disabledReason={
          !props.runId
            ? "Open a run from Past Runs to manage it."
            : !canDeleteLocalRuns()
              ? "Only local development runs can be deleted."
              : undefined
        }
        key={props.runId ?? "home"}
      />
    </>
  );
}
