import Image from "next/image";
import Link from "next/link";
import React from "react";
import { getPreviousRuns } from "./get-previous-runs";

export function Gallery(props: {
  admin?: boolean;
  legacyGalleryDateCutoff?: string;
}) {
  const headingId = React.useId();
  const heading = props.admin ? "Admin Gallery" : "Gallery";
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
        <GalleryGrid legacyGalleryDateCutoff={props.legacyGalleryDateCutoff} />
      </React.Suspense>
    </section>
  );
}
export type Gallery = typeof Gallery;

async function GalleryGrid(props: { legacyGalleryDateCutoff?: string }) {
  const cutoff =
    props.legacyGalleryDateCutoff === undefined
      ? Infinity
      : Date.parse(props.legacyGalleryDateCutoff);
  const { history } = await getPreviousRuns();
  const gifs = history?.flatMap(({ createdAt, gifUrl, runId }) =>
    gifUrl && createdAt.getTime() < cutoff ? [{ gifUrl, runId }] : [],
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
