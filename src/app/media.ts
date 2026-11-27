import {
  Output,
  Mp4OutputFormat,
  WebMOutputFormat,
  BufferTarget,
  CanvasSource,
  QUALITY_HIGH,
} from "mediabunny";

export type VideoFormat = "mp4" | "webm";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image"));
    img.src = src;
  });
}

export async function prepareImage(
  dataUrl: string,
  maxDim = 1280,
): Promise<string> {
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
}

export function videoEncodingSupported(): boolean {
  return (
    typeof window !== "undefined" && typeof window.VideoEncoder !== "undefined"
  );
}

export async function framesToVideoUrl(
  frames: string[],
  format: VideoFormat,
  size = 400,
  frameDuration = 0.375,
): Promise<{ url: string; mimeType: string }> {
  if (!videoEncodingSupported()) {
    throw new Error(
      "This browser does not support video encoding (WebCodecs).",
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const codec = format === "mp4" ? "avc" : "vp9";
  const mimeType = format === "mp4" ? "video/mp4" : "video/webm";
  const outputFormat =
    format === "mp4" ? new Mp4OutputFormat() : new WebMOutputFormat();

  const output = new Output({
    format: outputFormat,
    target: new BufferTarget(),
  });
  const source = new CanvasSource(canvas, { codec, quality: QUALITY_HIGH });
  output.addVideoTrack(source);
  await output.start();

  let timestamp = 0;
  for (const src of frames) {
    const img = await loadImage(src);
    ctx.fillStyle = "#141414";
    ctx.fillRect(0, 0, size, size);

    const scale = Math.min(size / img.width, size / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);

    await source.add(timestamp, frameDuration);
    timestamp += frameDuration;
  }

  await output.finalize();
  const blob = new Blob([output.target.buffer!], { type: mimeType });
  return { url: URL.createObjectURL(blob), mimeType };
}
