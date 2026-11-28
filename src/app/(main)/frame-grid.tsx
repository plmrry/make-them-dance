"use client";

import * as d3 from "d3";
import Image from "next/image";
import { frameCount } from "./use-frame-progress";

const frameIndices = d3.range(frameCount);

export function FrameGrid(props: {
  frames: readonly string[];
  pending: boolean;
}) {
  return (
    <div
      aria-label="Dance frames"
      className="grid aspect-square grid-cols-4 grid-rows-4 gap-4 [rule:solid_thin_rgb(from_white_r_g_b/40%)]"
      role="group"
    >
      {frameIndices.map((index) => (
        <div
          aria-busy={
            (props.pending && index === props.frames.length) || undefined
          }
          className="relative overflow-hidden aria-busy:animate-pulse aria-busy:bg-white"
          key={index}
        >
          {props.frames[index] && (
            <Image
              alt={`Dance frame ${index + 1}`}
              className="object-cover"
              fill
              loading="eager"
              src={props.frames[index]}
              unoptimized
            />
          )}
        </div>
      ))}
    </div>
  );
}
