import { head, list } from "@vercel/blob";
import { io } from "next/cache";
import Link from "next/link";
import React from "react";
import { GallerySubmissionActions } from "./@admin/gallery-submission-actions";
import { GalleryGifDialog } from "./gallery-gif-dialog";
import { GalleryThumbnail } from "./gallery-thumbnail";
import { getPreviousRuns } from "./get-previous-runs";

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
  const [{ history }, runIds] = await Promise.all([
    getPreviousRuns(),
    props.runIds,
  ]);
  const gifs = history?.flatMap(
    ({ createdAt, dataDeleted, gifUrl, runId, status }) => {
      if (
        status !== "completed" ||
        dataDeleted ||
        (runIds !== undefined && !runIds.has(runId)) ||
        !(createdAt.getTime() < cutoff)
      )
        return [];
      if (gifUrl) return [{ gifUrl, runId }];
      return props.admin
        ? []
        : [{ gifUrl: `dance-output/${runId}/dance.gif`, runId }];
    },
  );
  if (!gifs?.length) return null;

  const tiles = props.admin ? gifs : await getBlobGifs(gifs);
  if (!tiles.length) return null;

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
    </div>
  );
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
