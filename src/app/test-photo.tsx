import type { RecentDanceRun } from "./dance-run-list";
import { DanceRunList } from "./dance-run-list";

const photos = [
  {
    title: "Beach portrait",
    file: "/beach-reference.jpeg",
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Image-E07A1EE1-yiaFtDPttRbYRd4hTTk3HWly0sz27x.jpeg",
    alt: "Black-and-white portrait of a person in a straw hat at the beach",
  },
  {
    title: "Paddle pose",
    file: "/paddler.jpeg",
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/A11BBBDE-C0BA-4A92-8663-2F50BF8465D3_1_102_o-tRUqv1GRh84mZmms8nnGaVnFIN1CGR.jpeg",
    alt: "Paddler in a blue life vest holding a yellow paddle",
  },
  {
    title: "Living room",
    file: "/living-room.jpeg",
    src: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/80ACF0FE-35FC-4C3F-B196-06284368E069_1_102_o-UHilSfeCQi5YngRJPuuDTWdnj2dkSW.jpeg",
    alt: "Person posing with both hands raised beneath a ceiling fan",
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
              aria-label={`Use ${photo.title.toLowerCase()}`}
              onClick={() => props.onSelect(photo.file)}
              className="flex w-full cursor-pointer items-center gap-4 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <img
                src={photo.src}
                onError={(event) => {
                  if (event.currentTarget.getAttribute("src") !== photo.file)
                    event.currentTarget.src = photo.file;
                }}
                alt={photo.alt}
                width={96}
                height={72}
                className="h-16 w-20 rounded-md bg-muted object-contain"
              />
              <span className="font-semibold">{photo.title}</span>
              <span aria-hidden="true" className="ml-auto pr-2">
                →
              </span>
            </button>
            <DanceRunList runs={props.recentRuns[photo.file] ?? []} />
          </div>
        ))}
      </div>
    </section>
  );
}
