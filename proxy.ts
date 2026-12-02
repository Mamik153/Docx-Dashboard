import { NextResponse, type NextRequest } from "next/server"

import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const session = await verifySessionToken(token)

  if (pathname.startsWith("/documents")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url)
      loginUrl.searchParams.set("next", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/documents", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/documents/:path*", "/login"],
}
