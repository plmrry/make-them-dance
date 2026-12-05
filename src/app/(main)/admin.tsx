import { Button } from "@base-ui/react/button";
import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import React from "react";
import { getRun } from "workflow/api";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { AdminLogin } from "./admin-login";
import { hasAdminSession, lockAdmin, unlockAdmin } from "./admin-session";
import { debug } from "./debug";
import { deleteRunData } from "./delete-run-data";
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
  if (!(await hasAdminSession())) return "Unlock Admin to delete this run.";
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

export async function Admin(props: { fallback?: boolean; runId?: string }) {
  if (props.fallback) {
    return <p className="text-muted-foreground">Loading admin…</p>;
  }
  if (!(await hasAdminSession()))
    return <AdminLogin unlockAction={unlockAdmin} />;

  const showLocalDelete = canDeleteLocalRuns();

  return (
    <>
      <DeleteWorkflow
        deleteAction={
          props.runId && showLocalDelete
            ? deleteWorkflowAction.bind(null, props.runId)
            : undefined
        }
        deleteDataAction={
          props.runId ? deleteRunData.bind(null, props.runId) : undefined
        }
        disabledReason={
          !props.runId
            ? "Open a run from Successful Workflows to manage it."
            : undefined
        }
        key={props.runId ?? "home"}
        showLocalDelete={showLocalDelete}
      />
      <section
        aria-labelledby="past-runs-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2
          className="text-center text-3xl font-semibold"
          id="past-runs-heading"
        >
          Successful Workflows
        </h2>
        <React.Suspense
          fallback={
            <p className="text-center text-muted-foreground">
              Loading workflow history…
            </p>
          }
          name="Successful Workflows"
        >
          <PastRunList currentRunId={props.runId} />
        </React.Suspense>
      </section>
      <form action={lockAdmin}>
        <Button
          className="cursor-pointer rounded-xl px-4 py-2 outline outline-muted-foreground"
          type="submit"
        >
          Lock Admin
        </Button>
      </form>
    </>
  );
}
export type Admin = typeof Admin;
