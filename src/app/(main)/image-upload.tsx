"use client";

import React from "react";
import Image from "next/image";

export function ImageUpload() {
  const [selectedFile, setSelectedFile] = React.useState<File | undefined>(
    undefined,
  );

  return (
    <>
      <label className="relative grid aspect-square w-full cursor-pointer place-items-center rounded-xl p-3 outline outline-muted-foreground/50 [grid-template-areas:'upload']">
        {selectedFile ? (
          <Image
            alt="Selected image"
            className="size-[90%] rounded-md object-cover [grid-area:upload]"
            fill
            src={URL.createObjectURL(selectedFile)}
          />
        ) : (
          <span className="pointer-events-none text-center text-7xl [grid-area:upload]">
            Upload
          </span>
        )}
        <input
          accept="image/*"
          className="text-transparent [grid-area:upload]"
          name="image"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            setSelectedFile(file);
          }}
          required
          type="file"
        />
      </label>
    </>
  );
}
