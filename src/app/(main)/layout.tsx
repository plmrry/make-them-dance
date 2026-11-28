"use client";

import React from "react";
import Link from "next/link";
import { ImageUpload, ImageUploadContext } from "./image-upload";

function ImageUploadLayout(props: { children: React.ReactNode }) {
  const [selectedFile, setSelectedFile] = React.useState<File>();

  return (
    <ImageUploadContext value={{ selectedFile, setSelectedFile }}>
      <React.Suspense fallback={null}>
        <ImageUpload />
      </React.Suspense>
      {props.children}
    </ImageUploadContext>
  );
}

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
      <Link href="/">
        <header className="text-center text-9xl">Make Them Dance</header>
      </Link>
      <ImageUploadLayout>{props.children}</ImageUploadLayout>
    </main>
  );
}
