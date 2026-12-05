import { getVercelOidcToken } from "@vercel/oidc";

export async function getPrivateBlobOptions() {
  const storeId = process.env.BLOB_PRIVATE_STORE_ID;
  if (!storeId) throw new Error("Missing BLOB_PRIVATE_STORE_ID.");
  return {
    access: "private",
    oidcToken: await getVercelOidcToken(),
    storeId,
  } as const;
}
export type getPrivateBlobOptions = typeof getPrivateBlobOptions;
