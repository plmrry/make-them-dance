import React from "react";
import { notFound } from "next/navigation";
import { hasAdminSession } from "../../../(main)/@admin/admin-session";
import { listing, validPath } from "./storage";

async function Files(props: {
  fallback?: boolean;
  searchParams: PageProps<"/admin/files">["searchParams"];
}) {
  if (props.fallback) return <p>Loading files…</p>;
  if (!(await hasAdminSession())) notFound();

  const { cursor, folder = "", source = "blob" } = await props.searchParams;
  if (
    (source !== "blob" && source !== "sandbox") ||
    typeof folder !== "string" ||
    (folder && !validPath(folder)) ||
    Array.isArray(cursor) ||
    (source === "sandbox" && cursor && !/^\d{1,9}$/.test(cursor))
  )
    notFound();
  const prefix = folder ? folder + "/" : "";
  const parts = folder ? folder.split("/") : [];
  const result = await listing(source, folder, cursor).catch(() => null);
  function locationFor(path: string, next?: string) {
    const query = new URLSearchParams({ folder: path, source: String(source) });
    if (next) query.set("cursor", next);
    return "/admin/files?" + query;
  }
  return (
    <>
      <nav aria-label="Storage" className="flex gap-3">
        {(["blob", "sandbox"] as const).map((key) => (
          <a
            aria-current={key === source ? "page" : undefined}
            className="rounded-xl border border-foreground/20 px-4 py-2 aria-[current=page]:bg-foreground aria-[current=page]:text-background"
            href={"/admin/files?source=" + key}
            key={key}
          >
            {key === "blob" ? "Private Blob" : "Sandbox"}
          </a>
        ))}
      </nav>
      <p className="text-sm text-muted-foreground">
        Opening Sandbox can wake the existing sandbox to read its /data drive.
      </p>
      <nav aria-label="Breadcrumbs" className="overflow-x-auto">
        <ol className="flex items-center gap-3 whitespace-nowrap">
          {[source === "blob" ? "Private Blob" : "/data", ...parts].map(
            (name, index) => (
              <li key={locationFor(parts.slice(0, index).join("/"))}>
                {index > 0 && <span aria-hidden="true">/ </span>}
                <a
                  aria-current={index === parts.length ? "page" : undefined}
                  className="underline aria-[current=page]:font-bold"
                  href={locationFor(parts.slice(0, index).join("/"))}
                >
                  {name}
                </a>
              </li>
            ),
          )}
        </ol>
      </nav>
      <ul className="divide-y divide-foreground/15 rounded-xl border border-foreground/20">
        {result?.folders.map((path) => (
          <li key={path}>
            <a
              className="block truncate p-4 hover:bg-foreground/10"
              href={locationFor(path)}
              title={path}
            >
              {path.slice(prefix.length)}/
            </a>
          </li>
        ))}
        {result?.files.map((file) => {
          const name = file.path.slice(prefix.length);
          const href =
            "/admin/files/file?" +
            new URLSearchParams({ path: file.path, source });
          return (
            <li className="flex items-center gap-4 p-4" key={file.path}>
              <div className="min-w-0 flex-1">
                <a
                  className="block truncate underline"
                  href={href}
                  title={name}
                >
                  {name}
                </a>
                <p className="text-sm text-muted-foreground">
                  {file.size.toLocaleString("en-US")} bytes ·{" "}
                  {file.date.toUTCString()}
                </p>
              </div>
              <a
                aria-label={`Download ${name}`}
                className="underline"
                href={href + "&download=1"}
              >
                Download
              </a>
            </li>
          );
        })}
        {result === null && (
          <li className="p-4">
            Couldn’t load files.{" "}
            <a className="underline" href={locationFor(folder, cursor)}>
              Retry
            </a>
          </li>
        )}
        {result && !result.folders.length && !result.files.length && (
          <li className="p-4">This folder is empty.</li>
        )}
      </ul>
      {result?.next && (
        <a className="underline" href={locationFor(folder, result.next)}>
          Next page →
        </a>
      )}
    </>
  );
}

export default function FileBrowser(props: PageProps<"/admin/files">) {
  return (
    <main className="mx-auto grid max-w-4xl grid-cols-1 gap-6 p-6">
      <a className="justify-self-start underline" href="/">
        ← Make Them Dance
      </a>
      <h1 className="text-3xl font-semibold">File browser</h1>
      <React.Suspense
        fallback={<Files fallback searchParams={props.searchParams} />}
      >
        <Files searchParams={props.searchParams} />
      </React.Suspense>
    </main>
  );
}
export type FileBrowser = typeof FileBrowser;
