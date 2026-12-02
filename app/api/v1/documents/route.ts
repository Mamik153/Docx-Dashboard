import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import {
  createDocument,
  listDocumentsForUser,
} from "@/features/documents/service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import { createDocumentSchema } from "@/lib/validations/documents"

export async function GET(request: NextRequest) {
  try {
    const user = await requireSessionUser()
    const scopeParam = request.nextUrl.searchParams.get("scope")
    const scope =
      scopeParam === "owned" || scopeParam === "shared" ? scopeParam : "all"
    const folderId = request.nextUrl.searchParams.get("folderId")
    const query = request.nextUrl.searchParams.get("q") ?? undefined

    const db = await getDb()
    const result = await listDocumentsForUser(db, user.id, {
      scope,
      folderId,
      query,
    })
    return jsonOk(result)
  } catch (err) {
    return jsonError(err)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireSessionUser()
    const body = await request.json()
    const input = createDocumentSchema.parse(body)

    const db = await getDb()
    const document = await createDocument(db, user.id, input)
    return jsonOk({ document }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
