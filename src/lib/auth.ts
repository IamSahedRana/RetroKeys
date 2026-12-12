import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_PREFIX = "rk_o_";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSecret(): string {
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!secret) {
    throw new Error("Missing APPS_SCRIPT_SECRET");
  }
  return secret;
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string): string | null {
  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    // Ensure round-trip to avoid malformed input.
    if (toBase64Url(decoded) !== value) return null;
    return decoded;
  } catch {
    return null;
  }
}

function sign(orderId: string, phoneB64: string, secret: string): string {
  return createHmac("sha256", secret).update(`${orderId}.${phoneB64}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export function makeOrderCookieName(orderId: string): string {
  return `${COOKIE_PREFIX}${orderId}`;
}

export function createOrderToken(orderId: string, phone: string): string {
  const secret = getSecret();
  const phoneB64 = toBase64Url(phone);
  const sig = sign(orderId, phoneB64, secret);
  return `${phoneB64}.${sig}`;
}

export function verifyOrderToken(orderId: string, token: string): { phone: string } | null {
  let secret: string;
  try {
    secret = getSecret();
  } catch {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [phoneB64, sig] = parts;
  if (!phoneB64 || !sig) return null;

  const expected = sign(orderId, phoneB64, secret);
  if (!safeEqual(sig, expected)) return null;

  const phone = fromBase64Url(phoneB64);
  if (!phone) return null;
  return { phone };
}

export async function setOrderCookie(orderId: string, phone: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(makeOrderCookieName(orderId), createOrderToken(orderId, phone), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getOrderAccess(orderId: string): Promise<{ phone: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(makeOrderCookieName(orderId))?.value;
  if (!token) return null;
  return verifyOrderToken(orderId, token);
}
