import "server-only";
import { list } from "@vercel/blob";
import { Sandbox } from "@vercel/sandbox";
import { getPrivateBlobOptions } from "../../../(main)/private-blob";
import { danceSandbox } from "../../../(main)/workflow";

export function validPath(path: string) {
  return path
    .split("/")
    .every(
      (part) =>
        part && part !== "." && part !== ".." && !/[\\\p{Cc}]/u.test(part),
    );
}
export type validPath = typeof validPath;

export async function sandboxEntry(path: string, directory: boolean) {
  if (path && !validPath(path)) return null;
  const sandbox = await Sandbox.get({ name: danceSandbox.name, resume: true });
  let target: string = danceSandbox.mountPath;
  if (path) {
    const parts = path.split("/");
    for (const [index, part] of parts.entries()) {
      target += "/" + part;
      const stat = await sandbox.fs.lstat(target);
      if (
        directory || index < parts.length - 1
          ? !stat.isDirectory()
          : !stat.isFile()
      )
        return null;
    }
  }
  return { sandbox, target };
}
export type sandboxEntry = typeof sandboxEntry;

export async function listing(
  source: "blob" | "sandbox",
  folder: string,
  cursor?: string,
) {
  const prefix = folder ? folder + "/" : "";
  if (source === "blob") {
    const result = await list({
      ...(await getPrivateBlobOptions()),
      cursor,
      limit: 100,
      mode: "folded",
      prefix,
    });
    return {
      files: result.blobs
        .filter((blob) => blob.pathname !== prefix)
        .map((blob) => ({
          date: blob.uploadedAt,
          path: blob.pathname,
          size: blob.size,
        })),
      folders: result.folders.map((path) => path.replace(/\/$/, "")),
      next: result.hasMore ? result.cursor : undefined,
    };
  }
  const entry = await sandboxEntry(folder, true);
  if (!entry) return null;
  const { sandbox, target } = entry;
  const entries = (await sandbox.fs.readdir(target, { withFileTypes: true }))
    .filter((item) => item.isDirectory() || item.isFile())
    .sort(
      (a, b) =>
        Number(b.isDirectory()) - Number(a.isDirectory()) ||
        a.name.localeCompare(b.name, "en", { numeric: true }),
    );
  const start = Number(cursor ?? 0);
  const page = entries.slice(start, start + 50);
  const files = await Promise.all(
    page
      .filter((item) => item.isFile())
      .map(async (item) => {
        const stat = await sandbox.fs.lstat(target + "/" + item.name);
        return { date: stat.mtime, path: prefix + item.name, size: stat.size };
      }),
  );
  return {
    files,
    folders: page
      .filter((item) => item.isDirectory())
      .map((item) => prefix + item.name),
    next: start + 50 < entries.length ? String(start + 50) : undefined,
  };
}
export type listing = typeof listing;
