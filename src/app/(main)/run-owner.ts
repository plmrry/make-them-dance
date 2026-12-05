import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

const ownerCookie = "make_them_dance_run_owner";

export async function getRunOwnerHash(props: { create?: boolean } = {}) {
  const cookieStore = await cookies();
  let token = cookieStore.get(ownerCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) {
    if (!props.create) return;

    token = crypto.randomBytes(32).toString("base64url");
    cookieStore.set(ownerCookie, token, {
      httpOnly: true,
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }
  return crypto.hash("sha256", token);
}
export type getRunOwnerHash = typeof getRunOwnerHash;
