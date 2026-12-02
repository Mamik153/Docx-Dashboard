import { cookies } from "next/headers"

import { getEnv } from "@/config/env"

export const SESSION_COOKIE_NAME = "ajaia_session"
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

interface SessionPayload {
  userId: string
  exp: number
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((str.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder()
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  )
}

export async function signSessionToken(
  userId: string,
  secret = getEnv().authSecret
): Promise<string> {
  const payload: SessionPayload = {
    userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  }
  const enc = new TextEncoder()
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)))
  const key = await getHmacKey(secret)
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(payloadB64)
  )
  const sigB64 = toBase64Url(new Uint8Array(signature))
  return `${payloadB64}.${sigB64}`
}

export async function verifySessionToken(
  token: string | undefined | null,
  secret = getEnv().authSecret
): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) {
    return null
  }

  const [payloadB64, sigB64] = token.split(".")
  if (!payloadB64 || !sigB64) {
    return null
  }

  try {
    const enc = new TextEncoder()
    const key = await getHmacKey(secret)
    const sigBytes = fromBase64Url(sigB64)
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes as BufferSource,
      enc.encode(payloadB64)
    )
    if (!valid) {
      return null
    }

    const decoded = new TextDecoder().decode(fromBase64Url(payloadB64))
    const payload = JSON.parse(decoded) as SessionPayload
    if (!payload.userId || typeof payload.exp !== "number") {
      return null
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  const payload = await verifySessionToken(token)
  return payload?.userId ?? null
}

export function getSessionCookieOptions(isHttps = false) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: isHttps,
    maxAge: SESSION_TTL_SECONDS,
  }
}
