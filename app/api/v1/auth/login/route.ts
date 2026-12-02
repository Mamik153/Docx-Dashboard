import type { NextRequest } from "next/server"

import { loginOrCreateUser } from "@/features/auth/service"
import { jsonError, jsonOk } from "@/lib/api-response"
import {
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import { loginSchema } from "@/lib/validations/auth"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const input = loginSchema.parse(body)
    const db = await getDb()
    const user = await loginOrCreateUser(db, input)
    const token = await signSessionToken(user.id)

    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https"
    const cookieOpts = getSessionCookieOptions(isHttps)
    const response = jsonOk({ user })
    response.cookies.set(cookieOpts.name, token, cookieOpts)
    return response
  } catch (err) {
    return jsonError(err)
  }
}
