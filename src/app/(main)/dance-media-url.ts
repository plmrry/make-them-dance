export function isPrivateBlobUrl(url?: string) {
  const parsed = url && URL.parse(url);
  return Boolean(
    parsed &&
    parsed.protocol === "https:" &&
    parsed.hostname.endsWith(".private.blob.vercel-storage.com"),
  );
}
export type isPrivateBlobUrl = typeof isPrivateBlobUrl;

export function getDanceMediaUrl(url: string) {
  if (!isPrivateBlobUrl(url)) return url;
  const { pathname, search } = new URL(url);
  return `/media${pathname}${search}`;
}
export type getDanceMediaUrl = typeof getDanceMediaUrl;
