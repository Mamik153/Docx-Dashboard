import { listWorkspaceUsers } from "@/features/auth/service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"

export async function GET() {
  try {
    const db = await getDb()
    const users = await listWorkspaceUsers(db)
    return jsonOk({ users })
  } catch (err) {
    return jsonError(err)
  }
}
