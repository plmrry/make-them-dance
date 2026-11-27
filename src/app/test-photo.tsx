import Image from "next/image";
import type { RecentDanceRun } from "./dance-run-list";
import { DanceRunList } from "./dance-run-list";

const photos = [
  {
    file: "/beach-reference.jpeg",
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Image-E07A1EE1-yiaFtDPttRbYRd4hTTk3HWly0sz27x.jpeg",
  },
  {
    file: "/paddler.jpeg",
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/A11BBBDE-C0BA-4A92-8663-2F50BF8465D3_1_102_o-tRUqv1GRh84mZmms8nnGaVnFIN1CGR.jpeg",
  },
  {
    file: "/living-room.jpeg",
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/80ACF0FE-35FC-4C3F-B196-06284368E069_1_102_o-UHilSfeCQi5YngRJPuuDTWdnj2dkSW.jpeg",
  },
];

export function TestPhoto(props: {
  onSelect: (photo: string) => void;
  recentRuns: Record<string, RecentDanceRun[]>;
}) {
  return (
    <section aria-labelledby="demo-photos" className="mt-5">
      <h2 id="demo-photos" className="mb-3 text-sm font-medium">
        Or try a demo photo
      </h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {photos.map((photo) => (
          <div key={photo.file}>
            <button
              type="button"
              onClick={() => props.onSelect(photo.file)}
              className="flex w-full cursor-pointer items-center gap-4 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Image
                src={photo.src}
                alt="Paul Murray"
                width={100}
                height={100}
                className="h-16 w-20 rounded-md bg-muted object-contain"
              />
            </button>
            <DanceRunList runs={props.recentRuns[photo.file] ?? []} />
          </div>
        ))}
      </div>
    </section>
  );
}
