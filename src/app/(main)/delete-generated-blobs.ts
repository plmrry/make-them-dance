import { del, list } from "@vercel/blob";
import { getPrivateBlobOptions } from "./private-blob";

export async function deleteGeneratedBlobs(
  runId: string,
  privateStore: boolean,
) {
  const options = privateStore ? await getPrivateBlobOptions() : undefined;
  const urls: string[] = [];
  for (const [directory, filename] of [
    ["dance-frames", /^\d+$/],
    ["dance-output", /^dance\.(gif|mp4|webm)$/],
  ] as const) {
    const prefix = `${directory}/${runId}/`;
    let cursor: string | undefined;
    do {
      const page = await list({ ...options, cursor, prefix });
      for (const blob of page.blobs) {
        if (
          blob.pathname.startsWith(prefix) &&
          filename.test(blob.pathname.slice(prefix.length))
        )
          urls.push(blob.url);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  if (urls.length) await del(urls, options);
  return urls.length;
}
export type deleteGeneratedBlobs = typeof deleteGeneratedBlobs;
