import fs from "node:fs/promises"
import path from "node:path"
import type { NextRequest } from "next/server"

import { getUploadsDirectory } from "../route"

const SAFE_FILENAME_RE = /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i

const EXT_TO_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params
  if (!SAFE_FILENAME_RE.test(filename)) {
    return new Response("Not Found", { status: 404 })
  }

  const filePath = path.join(
    /*turbopackIgnore: true*/ getUploadsDirectory(),
    path.basename(filename)
  )
  try {
    const bytes = await fs.readFile(filePath)
    const ext = path.extname(filename).toLowerCase()
    const contentType = EXT_TO_MIME[ext] ?? "application/octet-stream"
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })
  } catch {
    return new Response("Not Found", { status: 404 })
  }
}
