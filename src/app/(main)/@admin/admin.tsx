import { Button } from "@base-ui/react/button";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { AdminLogin } from "./admin-login";
import { AdminPastRunList } from "./admin-past-run-list";
import { hasAdminSession, lockAdmin, unlockAdmin } from "./admin-session";
import { getPreviousRuns } from "./get-previous-runs";

export async function Admin(props: { fallback?: boolean; runId?: string }) {
  if (props.fallback) {
    return <p className="text-muted-foreground">Loading admin…</p>;
  }
  if (!(await hasAdminSession()))
    return <AdminLogin unlockAction={unlockAdmin} />;

  const previousRuns = getPreviousRuns();

  return (
    <>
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
      </section>
      <section
        aria-labelledby="gallery-heading"
        className="grid w-full grid-cols-1 gap-8"
      >
        <h3 className="text-center text-xl font-semibold" id="gallery-heading">
          Gallery
        </h3>
        <React.Suspense name="Gallery">
          <AdminGallery previousRuns={previousRuns} />
        </React.Suspense>
      </section>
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
          <AdminPastRunList
            currentRunId={props.runId}
            previousRuns={previousRuns}
          />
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

async function AdminGallery(props: {
  previousRuns: ReturnType<getPreviousRuns>;
}) {
  const { history } = await props.previousRuns;
  const gifs = history?.flatMap(({ gifUrl, runId }) =>
    gifUrl ? [{ gifUrl, runId }] : [],
  );
  if (!gifs?.length) return null;

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {gifs.map(({ gifUrl, runId }) => (
        <Link
          className="block aspect-square"
          href={`/run/${encodeURIComponent(runId)}`}
          key={runId}
          prefetch={false}
        >
          <Image
            alt={`Dance from run ${runId}`}
            className="size-full cursor-pointer object-cover"
            height={720}
            src={gifUrl}
            unoptimized
            width={720}
          />
        </Link>
      ))}
    </div>
  );
}
