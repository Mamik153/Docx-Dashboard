import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import { upsertDocumentShare } from "@/features/documents/service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import { upsertShareSchema } from "@/lib/validations/documents"

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id } = await context.params
    const body = await request.json()
    const input = upsertShareSchema.parse(body)

    const db = await getDb()
    const document = await upsertDocumentShare(db, id, user.id, input)
    return jsonOk({ document })
  } catch (err) {
    return jsonError(err)
  }
}
