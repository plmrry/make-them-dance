import React from "react";
import { list } from "@vercel/blob";
import { io } from "next/cache";
import { GalleryGifDialog } from "./gallery-gif-dialog";

export function Gallery() {
  const headingId = React.useId();
  return (
    <section
      aria-labelledby={headingId}
      className="grid w-full grid-cols-1 gap-8"
    >
      <header className="grid gap-1 text-center">
        <h2 className="text-xl font-semibold" id={headingId}>
          Gallery
        </h2>
        <p className="text-sm">Moderated submissions.</p>
      </header>
      <React.Suspense name="Gallery">
        <PublicGalleryGrid />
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
