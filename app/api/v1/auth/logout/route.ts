import { jsonOk } from "@/lib/api-response"
import { SESSION_COOKIE_NAME } from "@/lib/auth/session"

export async function POST() {
  const response = jsonOk({ loggedOut: true })
  response.cookies.delete(SESSION_COOKIE_NAME)
  return response
}
