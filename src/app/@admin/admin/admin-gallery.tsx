import { list } from "@vercel/blob";
import Link from "next/link";
import { getDanceMediaUrl } from "../../(main)/dance-media-url";
import { GalleryThumbnail } from "../../(main)/gallery-thumbnail";
import { getPreviousRuns } from "../../(main)/get-previous-runs";
import { getPrivateBlobOptions } from "../../(main)/private-blob";
import { GallerySubmissionActions } from "./gallery-submission-actions";

export async function AdminGallery(props: {
  runIds?: Promise<ReadonlySet<string>>;
  submissionTiles?: boolean;
}) {
  const [{ history }, runIds, storedGifs] = await Promise.all([
    getPreviousRuns(),
    props.runIds,
    props.submissionTiles ? undefined : getAdminGalleryGifs(),
  ]);
  const gifs = (history ?? []).flatMap(
    ({ dataDeleted, gifUrl, runId, status }) => {
      const storedUrl = storedGifs?.get(runId);
      storedGifs?.delete(runId);
      if (
        status !== "completed" ||
        dataDeleted ||
        (runIds !== undefined && !runIds.has(runId))
      )
        return [];
      const url = storedUrl ?? gifUrl;
      return url ? [{ gifUrl: getDanceMediaUrl(url), runId }] : [];
    },
  );
  for (const [runId, url] of storedGifs ?? []) {
    gifs.push({ gifUrl: getDanceMediaUrl(url), runId });
  }
  if (!gifs.length)
    return (
      <p className="text-muted-foreground">
        {props.submissionTiles ? "No pending submissions." : "No GIFs found."}
      </p>
    );

  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {gifs.map(({ gifUrl, runId }) => {
        const image = (
          <GalleryThumbnail alt={`Dance from run ${runId}`} gifUrl={gifUrl} />
        );

        if (props.submissionTiles)
          return (
            <div className="group relative aspect-square" key={runId}>
              {image}
              <GallerySubmissionActions runId={runId} />
            </div>
          );

        return (
          <Link
            className="block aspect-square cursor-pointer"
            data-button-metric="admin_open_gallery_run"
            href={`/run/${encodeURIComponent(runId)}`}
            key={runId}
            prefetch={false}
          >
            {image}
          </Link>
        );
      })}
    </div>
  );
}
export type AdminGallery = typeof AdminGallery;

async function getAdminGalleryGifs() {
  const stores = await Promise.allSettled([
    listOutputs(false),
    listOutputs(true),
  ]);
  const gifs = new Map<string, string>();
  for (const result of stores) {
    if (result.status === "fulfilled") {
      for (const [runId, url] of result.value) gifs.set(runId, url);
    } else {
      console.error("Could not list admin gallery GIFs", result.reason);
    }
  }
  return gifs;
}

async function listOutputs(privateStore: boolean) {
  const options = privateStore ? await getPrivateBlobOptions() : undefined;
  const gifs = new Map<string, string>();
  let cursor: string | undefined;
  do {
    const page = await list({ ...options, cursor, prefix: "dance-output/" });
    for (const blob of page.blobs) {
      const match =
        /^dance-output\/(wrun_[a-zA-Z0-9_-]{1,123})\/dance\.gif$/.exec(
          blob.pathname,
        );
      if (match) gifs.set(match[1], blob.url);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return gifs;
}
