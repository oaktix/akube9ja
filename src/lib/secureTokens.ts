import crypto from "crypto";

function signingSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error("AUTH_SECRET is missing or shorter than 32 characters.");
  }
  return secret.trim();
}

/** Keyed hash, so stored codes and ID numbers cannot be reversed from the database alone. */
export function keyedHash(scope: string, value: string): string {
  return crypto.createHmac("sha256", signingSecret()).update(`${scope}:${value}`).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

/** Creates a short-lived signed token holding data the server must be able to trust later. */
export function signPayload(scope: string, payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })
  ).toString("base64url");
  return `${body}.${keyedHash(scope, body)}`;
}

export function readSignedPayload<T>(scope: string, token: unknown): T | null {
  if (typeof token !== "string") return null;
  const [body, signature] = token.split(".");
  if (!body || !signature || !safeEqual(signature, keyedHash(scope, body))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return payload.exp > Date.now() / 1000 ? (payload as T) : null;
  } catch {
    return null;
  }
}
