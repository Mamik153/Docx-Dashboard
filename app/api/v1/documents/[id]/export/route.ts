import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import { getDocumentForUser } from "@/features/documents/service"
import { jsonError, ValidationError } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import {
  exportDocument,
  type ExportFormat,
} from "@/lib/exporters/document-export"

const VALID_FORMATS = new Set<ExportFormat>(["docx", "pdf", "md"])

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser()
    const { id } = await context.params
    const formatParam = request.nextUrl.searchParams
      .get("format")
      ?.toLowerCase() as ExportFormat | undefined

    if (!formatParam || !VALID_FORMATS.has(formatParam)) {
      throw new ValidationError(
        "Unsupported export format. Supported formats: docx, pdf, md."
      )
    }

    const db = await getDb()
    const doc = await getDocumentForUser(db, id, user.id)
    const { buffer, contentType, fileName } = await exportDocument(
      doc,
      formatParam
    )

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(buffer.byteLength),
      },
    })
  } catch (err) {
    return jsonError(err)
  }
}
