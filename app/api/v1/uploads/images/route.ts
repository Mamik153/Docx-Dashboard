import fs from "node:fs/promises"
import path from "node:path"
import type { NextRequest } from "next/server"

import { siteConfig } from "@/config/site"
import { requireSessionUser } from "@/features/auth/server"
import { jsonError, jsonOk, ValidationError } from "@/lib/api-response"

const MIME_TO_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
}

export function getUploadsDirectory(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), "data", "uploads")
}

export async function POST(request: NextRequest) {
  try {
    await requireSessionUser()
    const formData = await request.formData()
    const file = formData.get("file")

    if (!(file instanceof File)) {
      throw new ValidationError("Please choose an image file to upload")
    }

    if (file.size === 0) {
      throw new ValidationError("Uploaded image file is empty")
    }

    if (file.size > siteConfig.imageUpload.maxBytes) {
      throw new ValidationError(
        `Image exceeds the ${siteConfig.imageUpload.maxLabel} maximum size limit`
      )
    }

    const extFromName = path.extname(file.name).toLowerCase()
    const extFromMime = MIME_TO_EXT[file.type.toLowerCase()]
    const ext =
      extFromMime ??
      ((siteConfig.imageUpload.supportedExtensions as readonly string[]).includes(
        extFromName
      )
        ? extFromName
        : null)

    if (!ext) {
      throw new ValidationError(
        `Unsupported image type. Supported formats: ${siteConfig.imageUpload.supportedExtensions.join(", ")}`
      )
    }

    const fileName = `${crypto.randomUUID()}${ext}`
    const uploadDir = getUploadsDirectory()
    await fs.mkdir(uploadDir, { recursive: true })
    const buffer = Buffer.from(await file.arrayBuffer())
    await fs.writeFile(
      path.join(/*turbopackIgnore: true*/ uploadDir, fileName),
      buffer
    )

    return jsonOk(
      {
        url: `/api/v1/uploads/images/${fileName}`,
        fileName: file.name,
        size: file.size,
      },
      201
    )
  } catch (err) {
    return jsonError(err)
  }
}
