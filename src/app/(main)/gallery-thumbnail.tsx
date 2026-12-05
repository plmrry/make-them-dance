"use client";

import Image from "next/image";
import React from "react";

const sampleSize = 128;
const samples = Array.from({ length: sampleSize }, (_, index) => index);
const edgeOffsets = samples.slice(0, sampleSize / 2);

function getThumbnailScale(image: HTMLImageElement) {
  if (!image.naturalWidth || image.naturalWidth !== image.naturalHeight)
    return 1;

  const canvas = document.createElement("canvas");
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const context = canvas.getContext("2d");
  if (!context) return 1;

  context.drawImage(image, 0, 0, sampleSize, sampleSize);
  const { data } = context.getImageData(0, 0, sampleSize, sampleSize);

  function isBlack(x: number, y: number) {
    const index = (y * sampleSize + x) * 4;
    return data[index] <= 8 && data[index + 1] <= 8 && data[index + 2] <= 8;
  }

  const horizontalPadding = edgeOffsets.findIndex((edge) =>
    samples.some(
      (y) => !isBlack(edge, y) || !isBlack(sampleSize - 1 - edge, y),
    ),
  );
  const verticalPadding = edgeOffsets.findIndex((edge) =>
    samples.some(
      (x) => !isBlack(x, edge) || !isBlack(x, sampleSize - 1 - edge),
    ),
  );
  const padding = Math.max(0, horizontalPadding, verticalPadding);
  return sampleSize / (sampleSize - 2 * padding);
}

export function GalleryThumbnail(props: { alt: string; gifUrl: string }) {
  const [scale, setScale] = React.useState(1);

  return (
    <div className="aspect-square w-full overflow-hidden [contain-intrinsic-block-size:auto_0px] [contain-intrinsic-inline-size:auto_0px] [content-visibility:auto]">
      <Image
        alt={props.alt}
        className="size-full object-cover"
        crossOrigin="anonymous"
        height={720}
        onLoad={(event) => setScale(getThumbnailScale(event.currentTarget))}
        src={props.gifUrl}
        style={{ scale }}
        unoptimized
        width={720}
      />
    </div>
  );
}
export type GalleryThumbnail = typeof GalleryThumbnail;
