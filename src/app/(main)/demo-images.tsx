"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { startWorkflowAction } from "./actions";
import Beach from "./demo-images/beach-reference.jpeg";
import Nowadays from "./demo-images/nowies.jpeg";
import Paddler from "./demo-images/paddler.jpeg";
import { uploadImage } from "./upload-image";

const demoImages = [
  [Beach, "beach.jpeg"],
  [Paddler, "paddler.jpeg"],
  [Nowadays, "nowies.jpeg"],
] as const;

export function DemoImages() {
  const router = useRouter();

  return (
    <div className="grid justify-center gap-4 sm:grid-cols-3">
      {demoImages.map(([image, filename]) => (
        <button
          className="aspect-square cursor-pointer rounded-xl p-3 outline outline-muted-foreground/50"
          key={filename}
          onClick={async () => {
            const response = await fetch(image.src);
            const blob = await response.blob();
            const file = new File([blob], filename, { type: blob.type });
            const { pathname, url } = await uploadImage(file);
            router.push(`/image/${encodeURIComponent(pathname)}`);
            await startWorkflowAction(url);
          }}
          type="button"
        >
          <Image
            alt="Image of a person"
            className="aspect-square rounded-md bg-muted object-cover"
            data-src={image}
            loading="eager"
            src={image}
          />
        </button>
      ))}
    </div>
  );
}
