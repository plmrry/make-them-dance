import { list } from "@vercel/blob";
import { io } from "next/cache";
import Link from "next/link";
import React from "react";
import { GallerySubmissionActions } from "./@admin/gallery-submission-actions";
import { getDanceMediaUrl } from "./dance-media-url";
import { GalleryGifDialog } from "./gallery-gif-dialog";
import { GalleryThumbnail } from "./gallery-thumbnail";
import { getPreviousRuns } from "./get-previous-runs";
import { getPrivateBlobOptions } from "./private-blob";

export function Gallery(props: {
  admin?: boolean;
  heading?: string;
  runIds?: Promise<ReadonlySet<string>>;
  submissionTiles?: boolean;
}) {
  const headingId = React.useId();
  const heading = props.admin ? "Admin Gallery" : "Gallery";
  const Heading = props.admin ? "h3" : "h2";

  return (
    <section
      aria-labelledby={headingId}
      className="grid w-full grid-cols-1 gap-8"
    >
      <header className="grid gap-1 text-center">
        <Heading className="text-xl font-semibold" id={headingId}>
          {props.heading ?? heading}
        </Heading>
        {!props.admin && <p className="text-sm">Moderated submissions.</p>}
      </header>
      <React.Suspense name={heading}>
        {props.admin ? (
          <AdminGalleryGrid
            runIds={props.runIds}
            submissionTiles={props.submissionTiles}
          />
        ) : (
          <PublicGalleryGrid />
        )}
      </React.Suspense>
    </section>
  );
}
export type Gallery = typeof Gallery;

async function PublicGalleryGrid() {
  await io();
  const gifs: { pathname: string; url: string }[] = [];
  let cursor: string | undefined;

  try {
    do {
      const page = await list({ cursor, prefix: "public-gallery/" });
      gifs.push(
        ...page.blobs.filter((blob) =>
          blob.pathname.toLowerCase().endsWith(".gif"),
        ),
      );
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  } catch (error) {
    console.error("Could not list public gallery GIFs", error);
  }

  if (!gifs.length) return null;

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {gifs.map(({ pathname, url }) => (
        <GalleryGifDialog gifUrl={url} key={pathname} />
      ))}
    </div>
  );
}

async function AdminGalleryGrid(props: {
  runIds?: Promise<ReadonlySet<string>>;
  submissionTiles?: boolean;
}) {
  const [{ history }, runIds, storedGifs] = await Promise.all([
    getPreviousRuns(),
    props.runIds,
    props.submissionTiles ? undefined : getAdminGalleryGifs(),
  ]);
  const gifs = (history ?? []).flatMap(
    ({ dataDeleted, gifUrl, runId, status }) => {
      const storedUrl = storedGifs?.get(runId);
      storedGifs?.delete(runId);
      if (
        status !== "completed" ||
        dataDeleted ||
        (runIds !== undefined && !runIds.has(runId))
      )
        return [];
      const url = storedUrl ?? gifUrl;
      return url ? [{ gifUrl: getDanceMediaUrl(url), runId }] : [];
    },
  );
  for (const [runId, url] of storedGifs ?? []) {
    gifs.push({ gifUrl: getDanceMediaUrl(url), runId });
  }
  if (!gifs.length) return null;

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {gifs.map(({ gifUrl, runId }) => {
        const image = (
          <GalleryThumbnail alt={`Dance from run ${runId}`} gifUrl={gifUrl} />
        );

        if (props.submissionTiles)
          return (
            <div className="group relative aspect-square" key={runId}>
              {image}
              <GallerySubmissionActions runId={runId} />
            </div>
          );

        return (
          <Link
            className="block aspect-square cursor-pointer"
            data-button-metric="admin_open_gallery_run"
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            {image}
          </Link>
        );
      })}
    </div>
  );
}

async function getAdminGalleryGifs() {
  const stores = await Promise.allSettled([
    listOutputs(false),
    listOutputs(true),
  ]);
  const gifs = new Map<string, string>();
  for (const result of stores) {
    if (result.status === "fulfilled") {
      for (const [runId, url] of result.value) gifs.set(runId, url);
    } else {
      console.error("Could not list admin gallery GIFs", result.reason);
    }
  }
  return gifs;
}

async function listOutputs(privateStore: boolean) {
  const options = privateStore ? await getPrivateBlobOptions() : undefined;
  const gifs = new Map<string, string>();
  let cursor: string | undefined;
  do {
    const page = await list({ ...options, cursor, prefix: "dance-output/" });
    for (const blob of page.blobs) {
      const match =
        /^dance-output\/(wrun_[a-zA-Z0-9_-]{1,123})\/dance\.gif$/.exec(
          blob.pathname,
        );
      if (match) gifs.set(match[1], blob.url);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return gifs;
}
