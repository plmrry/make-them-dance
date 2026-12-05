import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import React from "react";
import { getRun } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { debug } from "./debug";
import { DeleteWorkflow } from "./delete-workflow";
import { PastRunList } from "./past-run-list";
import { makeThemDanceWorkflow } from "./workflow";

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

export async function Admin(props: { runId?: string }) {
  return (
    <React.Suspense name="Admin">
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
    </React.Suspense>
  );
}
