"use client";

import React from "react";
import { DemoImages } from "./demo-images";
import Image from "next/image";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import Beach from "./demo-images/beach-reference.jpeg";
import Nowadays from "./demo-images/nowies.jpeg";
import Paddler from "./demo-images/paddler.jpeg";

const demoImages = [
  [Beach, "beach.jpeg"],
  [Paddler, "paddler.jpeg"],
  [Nowadays, "nowies.jpeg"],
] as const;

export function ImageUpload() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useParams();

  const inputRef = React.useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = React.useState<File | undefined>();

  const handleSelectedFile = (file: File) => {
    setSelectedFile(file);
    const newSearchParams = new URLSearchParams(searchParams.toString());
    newSearchParams.set("image", file.name);
    router.replace(`${pathname}?${newSearchParams.toString()}`);
  };

  return (
    <>
      <section className="space-y-4" data-demo-images>
        <h2 className="text-center text-3xl">Upload an image</h2>
        <h2 className="text-center text-3xl">or choose a demo image</h2>
        <DemoImages />
      </section>
      {/* <input
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (!file) return;
          handleSelectedFile(file);
        }}
        ref={inputRef}
        type="file"
      />
      <button
        aria-label="Upload image"
        className="@container relative aspect-square cursor-pointer rounded-xl p-3 outline outline-muted-foreground/50"
        data-upload-image
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        {selectedFile ? (
          <Image
            alt="Selected image"
            className="rounded-md object-cover"
            fill
            src={URL.createObjectURL(selectedFile)}
          />
        ) : (
          <span className="text-center text-7xl">Upload</span>
        )}
      </button> */}
    </>
  );
}
