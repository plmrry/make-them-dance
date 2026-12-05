import "server-only";
import crypto from "node:crypto";
import { getToken } from "@vercel/connect";
import { io } from "next/cache";
import { cookies } from "next/headers";

const sessionCookie = "make_them_dance_admin_session";
const sessionMaxAge = 8 * 60 * 60;
const sessionCookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
} as const;
const sessionPattern = /^(\d{10})\.([A-Za-z0-9_-]{43})$/;

async function configuredPassword() {
  try {
    const password = await getToken("make-them-dance.com/admin", {
      subject: { type: "app" },
    });
    return password.length > 0 && password.length <= 1024
      ? password
      : undefined;
  } catch {
    return undefined;
  }
}

function matchesPassword(actual: string, expected: string) {
  return crypto.timingSafeEqual(
    crypto.createHash("sha256").update(actual).digest(),
    crypto.createHash("sha256").update(expected).digest(),
  );
}

function signature(expires: number, password: string) {
  return crypto
    .createHmac("sha256", password)
    .update(`make-them-dance/admin/session/v1:${expires}`)
    .digest("base64url");
}

export async function hasAdminSession() {
  const value = (await cookies()).get(sessionCookie)?.value;
  const parts = value?.match(sessionPattern);
  if (!parts) return false;

  await io();
  const expires = Number(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (expires <= now || expires > now + sessionMaxAge) return false;

  const password = await configuredPassword();
  if (!password) return false;

  return crypto.timingSafeEqual(
    Buffer.from(parts[2]),
    Buffer.from(signature(expires, password)),
  );
}
export type hasAdminSession = typeof hasAdminSession;

export async function unlockAdmin(_message: string, formData: FormData) {
  "use server";
  const password = formData.get("password");
  if (typeof password !== "string" || !password || password.length > 1024) {
    return "Incorrect password.";
  }

  const expected = await configuredPassword();
  if (!expected) return "Admin is unavailable. Please try again later.";
  if (!matchesPassword(password, expected)) return "Incorrect password.";

  const expires = Math.floor(Date.now() / 1000) + sessionMaxAge;
  (await cookies()).set(
    sessionCookie,
    `${expires}.${signature(expires, expected)}`,
    {
      ...sessionCookieOptions,
      maxAge: sessionMaxAge,
    },
  );
  return "";
}
export type unlockAdmin = typeof unlockAdmin;

export async function lockAdmin() {
  "use server";
  (await cookies()).set(sessionCookie, "", {
    ...sessionCookieOptions,
    maxAge: 0,
  });
}
export type lockAdmin = typeof lockAdmin;
