import type { NextRequest } from "next/server";
import { hasAdminSession } from "#/app/@admin/admin/admin-session";
import { isImageUploadPath } from "../../@upload/image-upload-path";
import { getVisibleDanceRun } from "../../get-visible-dance-run";
import { getPrivateBlobOptions } from "../../private-blob";
import { getRunOwnerHash } from "../../run-owner";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const [directory, id, filename] = path;
  const pathname = path.join("/");
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "sandbox; default-src 'none'",
    Vary: "Cookie",
    "X-Content-Type-Options": "nosniff",
  });
  const input =
    directory === "dance-input" &&
    /^[a-f0-9]{64}$/.test(id) &&
    isImageUploadPath(pathname, id);
  const generated =
    /^wrun_[a-zA-Z0-9_-]{1,123}$/.test(id) &&
    ((directory === "dance-frames" && /^\d+$/.test(filename)) ||
      (directory === "dance-output" &&
        /^dance\.(gif|mp4|webm)$/.test(filename)));
  if (path.length !== 3 || (!input && !generated))
    return new Response(null, { headers, status: 404 });
  if (!(await hasAdminSession())) {
    const allowed = input
      ? id === (await getRunOwnerHash())
      : await getVisibleDanceRun(id, true);
    if (!allowed) return new Response(null, { headers, status: 404 });
  }

  const { oidcToken, storeId } = await getPrivateBlobOptions();
  const origin = `https://${storeId.replace(/^store_/, "")}.private.blob.vercel-storage.com`;
  const range = request.headers.get("range");
  const upstream = await fetch(new URL(`/${pathname}?cache=0`, origin), {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${oidcToken}`,
      ...(range && { Range: range }),
    },
    redirect: "error",
    signal: request.signal,
  });
  for (const name of ["accept-ranges", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!upstream.ok) {
    await upstream.body?.cancel();
    return new Response(null, { headers, status: upstream.status });
  }
  for (const name of ["content-length", "content-type"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (request.nextUrl.searchParams.get("download") === "1")
    headers.set("Content-Disposition", `attachment; filename="${filename}"`);
  return new Response(upstream.body, { headers, status: upstream.status });
}
export type GET = typeof GET;
