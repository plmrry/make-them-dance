import type { NextRequest } from "next/server";
import { get } from "@vercel/blob";
import stream from "node:stream";
import { hasAdminSession } from "../../../../(main)/@admin/admin-session";
import { getPrivateBlobOptions } from "../../../../(main)/private-blob";
import { sandboxEntry, validPath } from "../storage";

const types = new Map([
  ["gif", "image/gif"],
  ["jpeg", "image/jpeg"],
  ["jpg", "image/jpeg"],
  ["mp4", "video/mp4"],
  ["png", "image/png"],
  ["webm", "video/webm"],
  ["webp", "image/webp"],
]);

export async function GET(request: NextRequest) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "sandbox; default-src 'none'",
    Vary: "Cookie",
    "X-Content-Type-Options": "nosniff",
  });
  const missing = new Response(null, { headers, status: 404 });
  if (!(await hasAdminSession())) return missing;
  const query = request.nextUrl.searchParams;
  const path = query.get("path");
  const source = query.get("source");
  if (!path || !validPath(path)) return missing;
  const name = path.split("/").at(-1)!;
  let type = types.get(name.split(".").at(-1)!.toLowerCase());
  let body: ReadableStream;
  try {
    if (source === "sandbox") {
      const entry = await sandboxEntry(path, false);
      if (!entry) return missing;
      const file = await entry.sandbox.readFile(
        { path: entry.target },
        { signal: request.signal },
      );
      if (!file) return missing;
      body = stream.Readable.toWeb(
        stream.Readable.from(file),
      ) as ReadableStream<Uint8Array>;
    } else if (source === "blob") {
      const result = await get(path, {
        ...(await getPrivateBlobOptions()),
        abortSignal: request.signal,
      });
      if (result?.statusCode !== 200) return missing;
      body = result.stream;
      type = Array.from(types.values()).find(
        (value) => value === result.blob.contentType.split(";")[0],
      );
    } else return missing;
  } catch {
    return missing;
  }
  headers.set("Content-Type", type ?? "application/octet-stream");
  if (!type || query.get("download") === "1")
    headers.set(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(name).replaceAll("'", "%27")}`,
    );
  else if (type === "video/mp4" || type === "video/webm")
    headers.set(
      "Content-Security-Policy",
      "sandbox allow-same-origin; default-src 'none'; media-src 'self'",
    );
  return new Response(body, { headers });
}
export type GET = typeof GET;
