import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import {
  deleteDocument,
  getDocumentForUser,
  updateDocument,
} from "@/features/documents/service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import { updateDocumentSchema } from "@/lib/validations/documents"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id } = await context.params
    const db = await getDb()
    const document = await getDocumentForUser(db, id, user.id)
    return jsonOk({ document })
  } catch (err) {
    return jsonError(err)
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id } = await context.params
    const body = await request.json()
    const patch = updateDocumentSchema.parse(body)

    const db = await getDb()
    const document = await updateDocument(db, id, user.id, patch)
    return jsonOk({ document })
  } catch (err) {
    return jsonError(err)
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id } = await context.params
    const db = await getDb()
    await deleteDocument(db, id, user.id)
    return jsonOk({ deleted: true })
  } catch (err) {
    return jsonError(err)
  }
}
