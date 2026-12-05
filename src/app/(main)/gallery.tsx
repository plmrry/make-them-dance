import { head, list } from "@vercel/blob";
import { io } from "next/cache";
import Link from "next/link";
import React from "react";
import { GallerySubmissionActions } from "./@admin/gallery-submission-actions";
import { getDanceMediaUrl, isPrivateBlobUrl } from "./dance-media-url";
import { GalleryGifDialog } from "./gallery-gif-dialog";
import { GalleryThumbnail } from "./gallery-thumbnail";
import { getPreviousRuns } from "./get-previous-runs";
import { getPrivateBlobOptions } from "./private-blob";

export function Gallery(props: {
  admin?: boolean;
  heading?: string;
  legacyGalleryDateCutoff?: string;
  publicGallery?: boolean;
  runIds?: Promise<ReadonlySet<string>>;
  submissionTiles?: boolean;
}) {
  const headingId = React.useId();
  const heading = props.admin ? "Admin Gallery" : "Gallery (Legacy)";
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
        {!props.admin && (
          <p className="text-sm">
            {props.publicGallery
              ? "Moderated submissions."
              : "Can be deleted at any time by anyone."}
          </p>
        )}
      </header>
      <React.Suspense name={heading}>
        {props.publicGallery ? (
          <PublicGalleryGrid />
        ) : (
          <GalleryGrid
            admin={props.admin}
            legacyGalleryDateCutoff={props.legacyGalleryDateCutoff}
            runIds={props.runIds}
            submissionTiles={props.submissionTiles}
          />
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

async function GalleryGrid(props: {
  admin?: boolean;
  legacyGalleryDateCutoff?: string;
  runIds?: Promise<ReadonlySet<string>>;
  submissionTiles?: boolean;
}) {
  const cutoff =
    props.legacyGalleryDateCutoff === undefined
      ? Infinity
      : Date.parse(props.legacyGalleryDateCutoff);
  const [{ history }, runIds, storedGifs] = await Promise.all([
    getPreviousRuns(),
    props.runIds,
    props.admin && !props.submissionTiles ? getAdminGalleryGifs() : undefined,
  ]);
  const gifs = (history ?? []).flatMap(
    ({ createdAt, dataDeleted, gifUrl, runId, status }) => {
      const storedUrl = storedGifs?.get(runId);
      storedGifs?.delete(runId);
      if (
        status !== "completed" ||
        dataDeleted ||
        (runIds !== undefined && !runIds.has(runId)) ||
        !(createdAt.getTime() < cutoff)
      )
        return [];
      if (!props.admin && isPrivateBlobUrl(gifUrl)) return [];
      const url = storedUrl ?? gifUrl;
      if (url) return [{ gifUrl: getDanceMediaUrl(url), runId }];
      return props.admin
        ? []
        : [{ gifUrl: `dance-output/${runId}/dance.gif`, runId }];
    },
  );
  const tiles = props.admin ? gifs : await getBlobGifs(gifs);
  if (!tiles.length && !storedGifs?.size) return null;

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {tiles.map(({ gifUrl, runId }) => {
        if (!props.admin)
          return <GalleryGifDialog gifUrl={gifUrl} key={runId} runId={runId} />;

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
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            {image}
          </Link>
        );
      })}
      {storedGifs &&
        Array.from(storedGifs, ([runId, url]) => (
          <GalleryGifDialog gifUrl={getDanceMediaUrl(url)} key={runId} />
        ))}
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

async function getBlobGifs(gifs: { gifUrl: string; runId: string }[]) {
  const results = await Promise.allSettled(
    gifs.map(async ({ gifUrl, runId }) => {
      const blob = await head(gifUrl);
      if (blob.contentType === "image/gif") return { gifUrl: blob.url, runId };
    }),
  );
  return results.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : [],
  );
}
