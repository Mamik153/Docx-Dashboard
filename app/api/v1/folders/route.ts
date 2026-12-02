import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import {
  createFolder,
  listFoldersForUser,
} from "@/features/documents/folders-service"
import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import { createFolderSchema } from "@/lib/validations/documents"

export async function GET() {
  try {
    const user = await requireSessionUser()
    const db = await getDb()
    const folders = await listFoldersForUser(db, user.id)
    return jsonOk({ folders })
  } catch (err) {
    return jsonError(err)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireSessionUser()
    const body = await request.json()
    const input = createFolderSchema.parse(body)
    const db = await getDb()
    const folder = await createFolder(db, user.id, input)
    return jsonOk({ folder }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
