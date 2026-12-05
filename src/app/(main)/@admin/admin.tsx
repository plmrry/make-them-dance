import { Button } from "@base-ui/react/button";
import React from "react";
import { deleteRunDataAction, deleteWorkflowAction } from "../actions";
import { hasAdminSession, lockAdmin, unlockAdmin } from "../admin-session";
import { AdminLogin } from "./admin-login";
import { AdminPastRunList } from "./admin-past-run-list";
import { DeleteWorkflow } from "./delete-workflow";

export async function Admin(props: { fallback?: boolean; runId?: string }) {
  if (props.fallback) {
    return <p className="text-muted-foreground">Loading admin…</p>;
  }
  if (!(await hasAdminSession()))
    return <AdminLogin unlockAction={unlockAdmin} />;

  return (
    <>
      <DeleteWorkflow
        deleteAction={
          props.runId ? deleteWorkflowAction.bind(null, props.runId) : undefined
        }
        deleteDataAction={
          props.runId ? deleteRunDataAction.bind(null, props.runId) : undefined
        }
        disabledReason={
          !props.runId
            ? "Open a run from Successful Workflows to manage it."
            : undefined
        }
        key={props.runId ?? "home"}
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
          <AdminPastRunList currentRunId={props.runId} />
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
