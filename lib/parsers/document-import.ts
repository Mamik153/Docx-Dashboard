import path from "node:path"
import mammoth from "mammoth"
import { marked } from "marked"
import sanitizeHtml from "sanitize-html"

import { siteConfig, type SupportedUploadExtension } from "@/config/site"
import { ValidationError } from "@/lib/api-response"
import { normalizeFontSizePx } from "@/features/documents/components/editor/font-size-extension"
import {
  buildDocxStyleMap,
  createDocxTransform,
  extractDocxStyles,
} from "./docx-styles"

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "a",
  "span",
  "img",
  "div",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
]

function preprocessIncomingHtml(rawHtml: string): string {
  // Normalize bare www.* links before sanitize-html runs scheme filtering
  return rawHtml.replace(
    /(<a\b[^>]*\bhref=["'])(www\.[^"']+)(["'])/gi,
    "$1https://$2$3"
  )
}

function extractClassAlignAndIndent(
  attribs: Record<string, string>
): Record<string, string> {
  const next = { ...attribs }
  const classes = (attribs.class ?? "").split(/\s+/).filter(Boolean)
  for (const cls of classes) {
    const alignMatch = /^ajaia-align-(left|center|right|justify)$/.exec(cls)
    if (alignMatch && !next["data-align"]) {
      next["data-align"] = alignMatch[1]
    }
    const indentMatch = /^ajaia-indent-([1-6])$/.exec(cls)
    if (indentMatch && !next["data-indent"]) {
      next["data-indent"] = indentMatch[1]
    }
  }
  if (!next["data-align"] && attribs.style) {
    const styleAlign = /text-align\s*:\s*(left|center|right|justify)/i.exec(
      attribs.style
    )
    if (styleAlign) {
      next["data-align"] = styleAlign[1].toLowerCase()
    }
  }
  delete next.class
  delete next.style
  return next
}

export function sanitizeDocumentHtml(rawHtml: string): string {
  const normalizedInput = preprocessIncomingHtml(rawHtml)
  return sanitizeHtml(normalizedInput, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      span: ["data-font-size"],
      img: ["src", "alt", "title", "width", "height", "data-align"],
      div: ["data-image-group", "data-layout"],
      p: ["data-align", "data-indent"],
      h1: ["data-align", "data-indent"],
      h2: ["data-align", "data-indent"],
      h3: ["data-align", "data-indent"],
      blockquote: ["data-align", "data-indent"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"],
      col: ["span"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      a: ["http", "https", "mailto"],
      img: ["http", "https", "data"],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        },
      }),
      span: (tagName, attribs) => {
        let size = normalizeFontSizePx(attribs["data-font-size"])
        if (!size && attribs.class) {
          const fsMatch = /\bajaia-fs-(\d+)\b/.exec(attribs.class)
          if (fsMatch) {
            size = normalizeFontSizePx(fsMatch[1])
          }
        }
        if (!size && attribs.style) {
          const styleMatch = /font-size\s*:\s*([^;]+)/i.exec(attribs.style)
          if (styleMatch) {
            size = normalizeFontSizePx(styleMatch[1])
          }
        }
        const spanAttribs: Record<string, string> = {}
        if (size) {
          spanAttribs["data-font-size"] = String(size)
        }
        return {
          tagName,
          attribs: spanAttribs,
        }
      },
      p: (tagName, attribs) => ({
        tagName,
        attribs: extractClassAlignAndIndent(attribs),
      }),
      h1: (tagName, attribs) => ({
        tagName,
        attribs: extractClassAlignAndIndent(attribs),
      }),
      h2: (tagName, attribs) => ({
        tagName,
        attribs: extractClassAlignAndIndent(attribs),
      }),
      h3: (tagName, attribs) => ({
        tagName,
        attribs: extractClassAlignAndIndent(attribs),
      }),
      blockquote: (tagName, attribs) => ({
        tagName,
        attribs: extractClassAlignAndIndent(attribs),
      }),
    },
  }).trim()
}

export function htmlToPlainText(html: string): string {
  return html
    .replace(/<\/(p|h1|h2|h3|li|blockquote|pre|div|tr|th|td)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function plainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").trim()
  if (!normalized) {
    return "<p></p>"
  }

  return normalized
    .split(/\n{2,}/)
    .map((paragraph) => {
      const lines = paragraph
        .split("\n")
        .map((line) => escapeHtml(line))
        .join("<br />")
      return `<p>${lines}</p>`
    })
    .join("")
}

export interface ParsedDocumentImport {
  suggestedTitle: string
  extension: SupportedUploadExtension
  contentHtml: string
  contentText: string
  wordCount: number
}

export function getSupportedExtension(
  fileName: string
): SupportedUploadExtension {
  const ext = path.extname(fileName).toLowerCase()
  const supported = siteConfig.upload.supportedExtensions as readonly string[]
  if (!ext || !supported.includes(ext)) {
    throw new ValidationError(
      `Unsupported file type "${ext || "unknown"}". Supported formats: ${siteConfig.upload.supportedExtensions.join(", ")}.`
    )
  }
  return ext as SupportedUploadExtension
}

export async function parseDocumentUpload(params: {
  fileName: string
  buffer: Buffer
}): Promise<ParsedDocumentImport> {
  const { fileName, buffer } = params
  const cleanName = path.basename(fileName.trim())
  if (!cleanName) {
    throw new ValidationError("File name is required")
  }

  const extension = getSupportedExtension(cleanName)

  if (buffer.byteLength === 0) {
    throw new ValidationError("Uploaded file is empty")
  }

  if (buffer.byteLength > siteConfig.upload.maxBytes) {
    throw new ValidationError(
      `File exceeds the ${siteConfig.upload.maxLabel} maximum upload limit`
    )
  }

  let rawHtml = ""

  if (extension === ".txt") {
    const text = buffer.toString("utf-8")
    rawHtml = plainTextToHtml(text)
  } else if (extension === ".md") {
    const markdown = buffer.toString("utf-8")
    rawHtml = await marked.parse(markdown, { async: true, gfm: true })
  } else if (extension === ".docx") {
    try {
      const styles = await extractDocxStyles(buffer)
      const result = await mammoth.convertToHtml(
        { buffer },
        {
          styleMap: buildDocxStyleMap(),
          transformDocument: createDocxTransform(styles),
        }
      )
      rawHtml = result.value || "<p></p>"
    } catch {
      throw new ValidationError(
        "Could not parse .docx file. Please verify it is a valid Word (.docx) document."
      )
    }
  }

  const contentHtml = sanitizeDocumentHtml(rawHtml) || "<p></p>"
  const contentText = htmlToPlainText(contentHtml)
  const wordCount = contentText ? contentText.split(/\s+/).length : 0

  const baseName = path.basename(cleanName, extension).trim()
  const suggestedTitle = (baseName || "Imported Document").slice(0, 120)

  return {
    suggestedTitle,
    extension,
    contentHtml,
    contentText,
    wordCount,
  }
}
