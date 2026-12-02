import type { NextRequest } from "next/server"

import { requireSessionUser } from "@/features/auth/server"
import { createDocument } from "@/features/documents/service"
import { jsonError, jsonOk, ValidationError } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import { parseDocumentUpload } from "@/lib/parsers/document-import"

export async function POST(request: NextRequest) {
  try {
    const user = await requireSessionUser()
    const formData = await request.formData()
    const file = formData.get("file")

    if (!(file instanceof File)) {
      throw new ValidationError("Please select a .txt, .md, or .docx file to upload")
    }

    const mode = formData.get("mode") === "fragment" ? "fragment" : "document"
    const customTitle = formData.get("title")
    const folderIdRaw = formData.get("folderId")
    const categoryRaw = formData.get("category")

    const arrayBuffer = await file.arrayBuffer()
    const parsed = await parseDocumentUpload({
      fileName: file.name,
      buffer: Buffer.from(arrayBuffer),
    })

    if (mode === "fragment") {
      return jsonOk({
        fragment: {
          fileName: file.name,
          suggestedTitle: parsed.suggestedTitle,
          contentHtml: parsed.contentHtml,
          wordCount: parsed.wordCount,
        },
      })
    }

    const title =
      typeof customTitle === "string" && customTitle.trim().length > 0
        ? customTitle.trim().slice(0, 120)
        : parsed.suggestedTitle

    const db = await getDb()
    const document = await createDocument(db, user.id, {
      title,
      category:
        typeof categoryRaw === "string" && categoryRaw.trim()
          ? categoryRaw.trim().slice(0, 40)
          : "Product",
      folderId:
        typeof folderIdRaw === "string" && folderIdRaw.trim()
          ? folderIdRaw.trim()
          : undefined,
      status: "Draft",
      contentHtml: parsed.contentHtml,
      contentJson: { type: "doc", content: [] },
      sourceFileName: file.name,
    })

    return jsonOk({ document }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
