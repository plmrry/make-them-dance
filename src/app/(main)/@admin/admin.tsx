import React from "react";
import { Button } from "@base-ui/react/button";
import { Gallery } from "../gallery";
import { AdminLogin } from "./admin-login";
import { AdminPastRunList } from "./admin-past-run-list";
import { hasAdminSession, lockAdmin, unlockAdmin } from "./admin-session";
import { getPendingGallerySubmissionRunIds } from "./get-pending-gallery-submission-run-ids";

export async function Admin(props: { fallback?: boolean; runId?: string }) {
  if (props.fallback) {
    return <p className="text-muted-foreground">Loading admin…</p>;
  }
  if (!(await hasAdminSession()))
    return <AdminLogin unlockAction={unlockAdmin} />;

  return (
    <div className="grid w-full justify-items-center gap-y-10 rounded-xl bg-red-800/50 p-6">
      <section
        aria-labelledby="delete-workflow-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h2
          className="text-center text-3xl font-semibold"
          id="delete-workflow-heading"
        >
          Admin
        </h2>
        <a
          className="justify-self-center rounded-xl px-4 py-2 outline outline-muted-foreground"
          href="/admin/files"
        >
          Browse files
        </a>
      </section>
      <Gallery
        admin
        heading="Gallery Submissions"
        runIds={getPendingGallerySubmissionRunIds()}
        submissionTiles
      />
      <Gallery admin />
      <section
        aria-labelledby="past-runs-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h3
          className="text-center text-xl font-semibold"
          id="past-runs-heading"
        >
          Previous Runs
        </h3>
        <React.Suspense
          fallback={
            <p className="text-center text-muted-foreground">
              Loading workflow history…
            </p>
          }
          name="Previous Runs"
        >
          <AdminPastRunList currentRunId={props.runId} />
        </React.Suspense>
      </section>
      <form action={lockAdmin}>
        <Button
          className="cursor-pointer rounded-xl px-4 py-2 outline outline-muted-foreground"
          data-button-metric="admin_close"
          type="submit"
        >
          Close Admin
        </Button>
      </form>
    </div>
  );
}
export type Admin = typeof Admin;
