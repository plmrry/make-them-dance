import Link from "next/link";
import React from "react";
import { ImageUpload } from "./image-upload";
import { StartOverButton } from "./start-over-button";

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
      <Link
        className="text-center text-9xl underline decoration-white/0 transition-colors hover:decoration-white hover:decoration-dotted"
        href="/"
      >
        Make Them Dance
      </Link>
      <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 shadow-huge outline outline-muted-foreground/50 [grid-template-areas:'upload']">
        <span className="pointer-events-none bg-transparent text-center text-7xl [grid-area:upload]">
          Upload
        </span>
        <React.Suspense name="ImageUpload">
          <ImageUpload />
        </React.Suspense>
      </label>
      <React.Suspense name="StartOverButton">
        <StartOverButton />
      </React.Suspense>
      {props.children}
    </main>
  );
}
