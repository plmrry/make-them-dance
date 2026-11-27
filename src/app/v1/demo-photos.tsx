import Image from "next/image";
import type { RecentDanceRun } from "./dance-run-list";
import Beach from "./demo-images/beach-reference.jpeg";
import LivingRoom from "./demo-images/living-room.jpeg";
import Paddler from "./demo-images/paddler.jpeg";

export function DemoPhotos(props: {
  onSelect: (photo: string) => void;
  recentRuns: Record<string, RecentDanceRun[]>;
}) {
  return (
    <section aria-labelledby="demo-photos" className="mt-5">
      <div className="grid justify-center gap-3 sm:grid-cols-3">
        {[Beach, Paddler, LivingRoom].map((image) => (
          <button
            className="w-full cursor-pointer items-center gap-4 rounded-xl border bg-card p-3"
            data-key={image.src}
            key={image.src}
            onClick={() => props.onSelect(image.src)}
            type="button"
          >
            <Image
              alt="Paul Murray"
              className="size-60 rounded-md bg-muted object-contain"
              src={image}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
