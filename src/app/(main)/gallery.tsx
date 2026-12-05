import { head } from "@vercel/blob";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { GalleryGifDialog } from "./gallery-gif-dialog";
import { getPreviousRuns } from "./get-previous-runs";

export function Gallery(props: {
  admin?: boolean;
  legacyGalleryDateCutoff?: string;
}) {
  const headingId = React.useId();
  const heading = props.admin ? "Admin Gallery" : "Gallery (v1)";
  const Heading = props.admin ? "h3" : "h2";

  return (
    <section
      aria-labelledby={headingId}
      className="grid w-full grid-cols-1 gap-8"
    >
      <Heading className="text-center text-xl font-semibold" id={headingId}>
        {heading}
      </Heading>
      <React.Suspense name={heading}>
        <GalleryGrid
          admin={props.admin}
          legacyGalleryDateCutoff={props.legacyGalleryDateCutoff}
        />
      </React.Suspense>
    </section>
  );
}
export type Gallery = typeof Gallery;

async function GalleryGrid(props: {
  admin?: boolean;
  legacyGalleryDateCutoff?: string;
}) {
  const cutoff =
    props.legacyGalleryDateCutoff === undefined
      ? Infinity
      : Date.parse(props.legacyGalleryDateCutoff);
  const { history } = await getPreviousRuns();
  const gifs = history?.flatMap(
    ({ createdAt, dataDeleted, gifUrl, runId, status }) => {
      if (
        status !== "completed" ||
        dataDeleted ||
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
      {tiles.map(({ gifUrl, runId }) =>
        props.admin ? (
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
        ) : (
          <GalleryGifDialog gifUrl={gifUrl} key={runId} />
        ),
      )}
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
