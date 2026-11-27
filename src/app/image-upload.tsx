"use client";

import React from "react";
import type { StaticImageData } from "next/image";
import Image from "next/image";
import Beach from "./demo-images/beach-reference.jpeg";
import Nowadays from "./demo-images/nowies.jpeg";
import Paddler from "./demo-images/paddler.jpeg";

export function ImageUpload(props: { children: React.ReactNode }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = React.useState<
    StaticImageData | string | undefined
  >(undefined);

  React.useEffect(() => {
    if (typeof selectedImage !== "string") return;
    return () => URL.revokeObjectURL(selectedImage);
  }, [selectedImage]);

  return (
    <>
      <section className="space-y-4" data-demo-images>
        <h2 className="text-center text-3xl">Upload an image</h2>
        <h2 className="text-center text-3xl">or choose a demo image</h2>
        <div className="grid justify-center gap-4 sm:grid-cols-3">
          {[Beach, Paddler, Nowadays].map((image) => (
            <button
              className="aspect-square cursor-pointer rounded-xl p-3 outline outline-muted-foreground/50"
              key={image.src}
              onClick={() => {
                if (inputRef.current) inputRef.current.value = "";
                setSelectedImage(image);
              }}
              type="button"
            >
              <Image
                alt="Image of a person"
                className="aspect-square rounded-md bg-muted object-cover"
                data-src={image.src}
                src={image}
              />
            </button>
          ))}
        </div>
      </section>
      <input
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (!file) return;
          setSelectedImage(URL.createObjectURL(file));
        }}
        ref={inputRef}
        type="file"
      />
      <button
        aria-label="Upload image"
        className="@container aspect-square cursor-pointer rounded-xl p-3 outline outline-muted-foreground/50"
        data-upload-image
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        {selectedImage ? (
          <Image
            alt="Selected image"
            className="size-full rounded-md object-cover"
            sizes="min(90dvw, 40rem)"
            src={selectedImage}
          />
        ) : (
          props.children
        )}
      </button>
    </>
  );
}
