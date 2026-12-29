// HMAC-SHA256 JWT for Cloudflare Workers runtime (no external dependencies)

const ALGORITHM = { name: "HMAC", hash: "SHA-256" };

function encode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function decode(str: string): Uint8Array<ArrayBuffer> {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const MIN_SECRET_LENGTH = 32;

async function importKey(secret: string | undefined): Promise<CryptoKey> {
  // Fail closed: a missing or short secret would make tokens easy to forge.
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error("JWT_SECRET is missing or too short");
  }
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    ALGORITHM,
    false,
    ["sign", "verify"]
  );
}

export interface JWTPayload {
  sub: string;
  username: string;
  displayName: string;
  role: string;
  permissions: string[];
  isGuest: boolean;
  email?: string;
  avatar?: string;
  iat: number;
  exp: number;
}

export async function signJWT(
  payload: Omit<JWTPayload, "iat" | "exp">,
  secret: string,
  expiresInSeconds = 30 * 24 * 60 * 60
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const full: JWTPayload = { ...payload, iat: now, exp: now + expiresInSeconds };
  const header = encode(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = encode(new TextEncoder().encode(JSON.stringify(full)));
  const input = `${header}.${body}`;
  const key = await importKey(secret);
  const sig = await crypto.subtle.sign(ALGORITHM, key, new TextEncoder().encode(input));
  return `${input}.${encode(new Uint8Array(sig))}`;
}

export async function verifyJWT(token: string, secret: string): Promise<JWTPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts as [string, string, string];
    const key = await importKey(secret);
    const valid = await crypto.subtle.verify(
      ALGORITHM,
      key,
      decode(sig),
      new TextEncoder().encode(`${header}.${body}`)
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(decode(body))) as JWTPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
