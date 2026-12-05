export function isImageUploadPath(pathname: string, ownerHash: string) {
  const prefix = `dance-input/${ownerHash}/`;
  return (
    pathname.startsWith(prefix) &&
    /^[0-9a-f-]{36}$/.test(pathname.slice(prefix.length))
  );
}
export type isImageUploadPath = typeof isImageUploadPath;
