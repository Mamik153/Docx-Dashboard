import { getOptionalSessionUser } from "@/features/auth/server"
import { jsonError, jsonOk } from "@/lib/api-response"

export async function GET() {
  try {
    const user = await getOptionalSessionUser()
    return jsonOk({ user })
  } catch (err) {
    return jsonError(err)
  }
}
