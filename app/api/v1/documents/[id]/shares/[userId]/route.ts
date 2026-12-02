import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import { revokeDocumentShare } from "@/features/documents/service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id, userId } = await context.params

    const db = await getDb()
    const document = await revokeDocumentShare(db, id, user.id, userId)
    return jsonOk({ document })
  } catch (err) {
    return jsonError(err)
  }
}
