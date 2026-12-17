import React from "react";
import { Button } from "@base-ui/react/button";
import { AdminGallery } from "./admin-gallery";
import { AdminLogin } from "./admin-login";
import { AdminPastRunList } from "./admin-past-run-list";
import { hasAdminSession, lockAdmin, unlockAdmin } from "./admin-session";
import { AdminTabs } from "./admin-tabs";
import { Files } from "./files/files";
import { getPendingGallerySubmissionRunIds } from "./get-pending-gallery-submission-run-ids";

export function Admin(props: {
  files?: boolean;
  searchParams: PageProps<"/admin">["searchParams"];
}) {
  return (
    <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-5 py-10">
      <a
        className="justify-self-start text-sm underline underline-offset-4"
        href="/"
      >
        ← Make Them Dance
      </a>
      <React.Suspense
        fallback={
          <AdminContent
            fallback
            files={props.files}
            searchParams={props.searchParams}
          />
        }
      >
        <AdminContent files={props.files} searchParams={props.searchParams} />
      </React.Suspense>
    </main>
  );
}
export type Admin = typeof Admin;

async function AdminContent(props: {
  fallback?: boolean;
  files?: boolean;
  searchParams: PageProps<"/admin">["searchParams"];
}) {
  if (props.fallback) return <p>Loading admin…</p>;
  if (!(await hasAdminSession()))
    return (
      <>
        <h1 className="text-center text-3xl font-semibold">Admin</h1>
        <AdminLogin unlockAction={unlockAdmin} />
      </>
    );
  const { source, tab } = await props.searchParams;
  const selected = props.files
    ? source === "sandbox"
      ? "sandbox"
      : "blob"
    : tab === "runs" || tab === "submissions"
      ? tab
      : "gallery";
  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">Admin</h1>
        <form action={lockAdmin}>
          <Button
            className="cursor-pointer rounded-xl border border-muted-foreground px-4 py-2 text-sm hover:bg-muted"
            type="submit"
          >
            Log out
          </Button>
        </form>
      </header>
      <AdminTabs value={selected}>
        {props.files ? (
          <React.Suspense
            fallback={<Files fallback searchParams={props.searchParams} />}
          >
            <Files searchParams={props.searchParams} />
          </React.Suspense>
        ) : selected === "runs" ? (
          <AdminPastRunList />
        ) : selected === "submissions" ? (
          <AdminGallery
            runIds={getPendingGallerySubmissionRunIds()}
            submissionTiles
          />
        ) : (
          <AdminGallery />
        )}
      </AdminTabs>
    </>
  );
}
