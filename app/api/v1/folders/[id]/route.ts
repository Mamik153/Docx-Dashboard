import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import { deleteFolder } from "@/features/documents/folders-service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id } = await context.params
    const db = await getDb()
    await deleteFolder(db, id, user.id)
    return jsonOk({ deleted: true })
  } catch (err) {
    return jsonError(err)
  }
}
