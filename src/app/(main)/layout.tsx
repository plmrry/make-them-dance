"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ImageUpload, ImageUploadContext } from "./image-upload";

function ImageUploadLayout(props: { children: React.ReactNode }) {
  const isHome = usePathname() === "/";
  const [selectedFile, setSelectedFile] = React.useState<File>();

  if (!isHome && selectedFile) {
    setSelectedFile(undefined);
  }

  return (
    <ImageUploadContext value={{ selectedFile, setSelectedFile }}>
      <React.Suspense fallback={null}>
        <ImageUpload key={isHome ? "home" : "run"} />
      </React.Suspense>
      {props.children}
    </ImageUploadContext>
  );
}

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
      <Link
        className="text-center text-9xl underline decoration-white/0 transition-colors hover:decoration-white hover:decoration-dotted"
        href="/"
      >
        Make Them Dance
      </Link>
      <React.Suspense fallback={null}>
        <ImageUploadLayout>{props.children}</ImageUploadLayout>
      </React.Suspense>
    </main>
  );
}
