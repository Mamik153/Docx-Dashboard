import fs from "node:fs/promises"
import path from "node:path"
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx"
import { jsPDF } from "jspdf"

import { getUploadsDirectory } from "@/app/api/v1/uploads/images/route"
import { htmlToPlainText } from "@/lib/parsers/document-import"
import type { DocumentDetail } from "@/types"

interface TipTapMark {
  type: string
  attrs?: Record<string, unknown>
}

interface TipTapNode {
  type: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: TipTapMark[]
  content?: TipTapNode[]
}

export type ExportFormat = "docx" | "pdf" | "md"

export function toSafeFilename(title: string, ext: ExportFormat): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `${slug || "document"}.${ext}`
}

function normalizeDocNodes(doc: DocumentDetail): TipTapNode[] {
  const json = doc.contentJson as unknown as TipTapNode | undefined
  if (json && Array.isArray(json.content) && json.content.length > 0) {
    return json.content.flatMap((node) =>
      node.type === "imageGroup" ? (node.content ?? []) : [node]
    )
  }
  const plain = htmlToPlainText(doc.contentHtml)
  if (!plain) return []
  return plain
    .split(/\n+/)
    .filter(Boolean)
    .map((line) => ({
      type: "paragraph",
      content: [{ type: "text", text: line }],
    }))
}

function hasMark(node: TipTapNode, type: string): TipTapMark | undefined {
  return node.marks?.find((m) => m.type === type)
}

function renderInlineMarkdown(nodes: TipTapNode[] | undefined): string {
  if (!nodes) return ""
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return "  \n"
      if (node.type === "image") {
        const src = String(node.attrs?.src ?? "")
        const alt = String(node.attrs?.alt ?? "image")
        return src ? `![${alt}](${src})` : ""
      }
      if (node.type !== "text") {
        return renderInlineMarkdown(node.content)
      }
      let out = node.text ?? ""
      if (!out) return ""
      if (hasMark(node, "code")) out = `\`${out}\``
      if (hasMark(node, "bold")) out = `**${out}**`
      if (hasMark(node, "italic")) out = `*${out}*`
      if (hasMark(node, "underline")) out = `<u>${out}</u>`
      if (hasMark(node, "strike")) out = `~~${out}~~`
      const link = hasMark(node, "link")
      if (link?.attrs?.href) {
        out = `[${out}](${String(link.attrs.href)})`
      }
      return out
    })
    .join("")
}

function renderListMarkdown(
  node: TipTapNode,
  ordered: boolean,
  depth = 0
): string {
  const indent = "  ".repeat(depth)
  const items = node.content ?? []
  return items
    .map((item, idx) => {
      const marker = ordered ? `${idx + 1}. ` : "- "
      const children = item.content ?? []
      const parts: string[] = []
      children.forEach((child, cIdx) => {
        if (child.type === "bulletList") {
          parts.push(renderListMarkdown(child, false, depth + 1))
        } else if (child.type === "orderedList") {
          parts.push(renderListMarkdown(child, true, depth + 1))
        } else {
          const line = renderInlineMarkdown(child.content)
          parts.push(cIdx === 0 ? `${indent}${marker}${line}` : `${indent}  ${line}`)
        }
      })
      return parts.join("\n")
    })
    .join("\n")
}

function renderTableMarkdown(node: TipTapNode): string {
  const rows = (node.content ?? []).filter((r) => r.type === "tableRow")
  if (rows.length === 0) return ""

  const matrix = rows.map((row) =>
    (row.content ?? []).map((cell) =>
      (cell.content ?? [])
        .map((c) => renderInlineMarkdown(c.content))
        .join(" ")
        .replace(/\|/g, "\\|")
        .trim()
    )
  )

  const colCount = Math.max(...matrix.map((r) => r.length), 1)
  const padRow = (r: string[]) =>
    Array.from({ length: colCount }, (_, i) => r[i] ?? "")

  const header = `| ${padRow(matrix[0]).join(" | ")} |`
  const divider = `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`
  const body = matrix
    .slice(1)
    .map((r) => `| ${padRow(r).join(" | ")} |`)
    .join("\n")

  return body ? `${header}\n${divider}\n${body}` : `${header}\n${divider}`
}

export function exportDocumentToMarkdown(doc: DocumentDetail): Buffer {
  const nodes = normalizeDocNodes(doc)
  const blocks: string[] = [`# ${doc.title}`]

  for (const node of nodes) {
    if (node.type === "heading") {
      const level = Math.min(Math.max(Number(node.attrs?.level ?? 1), 1), 3)
      const text = renderInlineMarkdown(node.content)
      if (text) blocks.push(`${"#".repeat(level)} ${text}`)
    } else if (node.type === "paragraph") {
      const text = renderInlineMarkdown(node.content)
      blocks.push(text)
    } else if (node.type === "bulletList") {
      blocks.push(renderListMarkdown(node, false))
    } else if (node.type === "orderedList") {
      blocks.push(renderListMarkdown(node, true))
    } else if (node.type === "blockquote") {
      const inner = (node.content ?? [])
        .map((c) => `> ${renderInlineMarkdown(c.content)}`)
        .join("\n")
      if (inner) blocks.push(inner)
    } else if (node.type === "codeBlock") {
      const code = (node.content ?? []).map((c) => c.text ?? "").join("")
      blocks.push(`\`\`\`\n${code}\n\`\`\``)
    } else if (node.type === "image") {
      const src = String(node.attrs?.src ?? "")
      const alt = String(node.attrs?.alt ?? "image")
      if (src) blocks.push(`![${alt}](${src})`)
    } else if (node.type === "table") {
      const mdTable = renderTableMarkdown(node)
      if (mdTable) blocks.push(mdTable)
    }
  }

  return Buffer.from(blocks.filter((b) => b !== "").join("\n\n") + "\n", "utf-8")
}

function resolveExportImageDimensions(
  attrs: Record<string, unknown> | undefined,
  defaults: { width: number; height: number; maxWidth: number; scale?: number }
): { width: number; height: number } {
  const rawWidth = Number(attrs?.width)
  const rawHeight = Number(attrs?.height)
  if (!Number.isFinite(rawWidth) || rawWidth <= 0) {
    return { width: defaults.width, height: defaults.height }
  }
  const scale = defaults.scale ?? 1
  const aspectRatio =
    Number.isFinite(rawHeight) && rawHeight > 0
      ? rawWidth / rawHeight
      : defaults.width / defaults.height
  const width = Math.round(
    Math.min(defaults.maxWidth, Math.max(48, rawWidth * scale))
  )
  const height = Math.round(Math.max(32, width / aspectRatio))
  return { width, height }
}

function resolveDocxAlignment(
  raw: unknown
): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  switch (raw) {
    case "center":
      return AlignmentType.CENTER
    case "right":
      return AlignmentType.RIGHT
    case "justify":
      return AlignmentType.JUSTIFIED
    case "left":
      return AlignmentType.LEFT
    default:
      return undefined
  }
}

function resolveDocxIndent(attrs: Record<string, unknown> | undefined) {
  const level = Number(attrs?.indent ?? 0)
  return Number.isFinite(level) && level > 0
    ? { left: Math.min(6, Math.round(level)) * 400 }
    : undefined
}

async function resolveImageBytes(
  src: string
): Promise<{ data: Uint8Array; type: "png" | "jpg" | "gif" } | null> {
  if (!src) return null

  const detectType = (hint: string): "png" | "jpg" | "gif" | null => {
    const lower = hint.toLowerCase()
    if (lower.includes("png")) return "png"
    if (lower.includes("jpg") || lower.includes("jpeg")) return "jpg"
    if (lower.includes("gif")) return "gif"
    return null
  }

  if (src.startsWith("/api/v1/uploads/images/")) {
    const fileName = path.basename(src)
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i.test(fileName)) {
      return null
    }
    try {
      const buf = await fs.readFile(
        path.join(/*turbopackIgnore: true*/ getUploadsDirectory(), fileName)
      )
      const type = detectType(fileName) ?? "png"
      return { data: new Uint8Array(buf), type }
    } catch {
      return null
    }
  }

  if (src.startsWith("data:image/")) {
    const match = /^data:image\/(png|jpeg|jpg|gif);base64,(.+)$/i.exec(src)
    if (!match) return null
    const buf = Buffer.from(match[2], "base64")
    const type = detectType(match[1]) ?? "png"
    return { data: new Uint8Array(buf), type }
  }

  return null
}

function buildDocxRuns(
  nodes: TipTapNode[] | undefined
): Array<TextRun | ExternalHyperlink> {
  if (!nodes) return []
  const runs: Array<TextRun | ExternalHyperlink> = []

  for (const node of nodes) {
    if (node.type === "hardBreak") {
      runs.push(new TextRun({ break: 1 }))
      continue
    }
    if (node.type !== "text") {
      runs.push(...buildDocxRuns(node.content))
      continue
    }
    const text = node.text ?? ""
    if (!text) continue

    const bold = Boolean(hasMark(node, "bold"))
    const italics = Boolean(hasMark(node, "italic"))
    const underline = hasMark(node, "underline") ? {} : undefined
    const strike = Boolean(hasMark(node, "strike"))
    const fontSizeMark = hasMark(node, "fontSize")
    const rawPx = Number(fontSizeMark?.attrs?.size)
    const docxHalfPoints =
      Number.isFinite(rawPx) && rawPx > 0
        ? Math.round(rawPx * 0.75 * 2)
        : undefined
    const linkMark = hasMark(node, "link")

    if (linkMark?.attrs?.href) {
      runs.push(
        new ExternalHyperlink({
          link: String(linkMark.attrs.href),
          children: [
            new TextRun({
              text,
              bold,
              italics,
              strike,
              size: docxHalfPoints,
              style: "Hyperlink",
              color: "4F46E5",
              underline: {},
            }),
          ],
        })
      )
    } else {
      runs.push(
        new TextRun({
          text,
          bold,
          italics,
          underline,
          strike,
          size: docxHalfPoints,
        })
      )
    }
  }

  return runs
}

export async function exportDocumentToDocx(
  doc: DocumentDetail
): Promise<Buffer> {
  const nodes = normalizeDocNodes(doc)
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      text: doc.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 200 },
    }),
  ]

  async function processBlock(node: TipTapNode) {
    if (node.type === "heading") {
      const level = Number(node.attrs?.level ?? 1)
      const heading =
        level === 1
          ? HeadingLevel.HEADING_1
          : level === 2
            ? HeadingLevel.HEADING_2
            : HeadingLevel.HEADING_3
      children.push(
        new Paragraph({
          heading,
          alignment: resolveDocxAlignment(node.attrs?.textAlign),
          indent: resolveDocxIndent(node.attrs),
          children: buildDocxRuns(node.content),
          spacing: { before: 160, after: 80 },
        })
      )
    } else if (node.type === "paragraph") {
      children.push(
        new Paragraph({
          alignment: resolveDocxAlignment(node.attrs?.textAlign),
          indent: resolveDocxIndent(node.attrs),
          children: buildDocxRuns(node.content),
          spacing: { after: 120 },
        })
      )
    } else if (node.type === "bulletList" || node.type === "orderedList") {
      const items = node.content ?? []
      items.forEach((item, index) => {
        const prefix = node.type === "orderedList" ? `${index + 1}. ` : "• "
        const firstPara = item.content?.find((c) => c.type === "paragraph")
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: prefix, bold: true }),
              ...buildDocxRuns(firstPara?.content ?? item.content),
            ],
            indent: { left: 360 },
            spacing: { after: 80 },
          })
        )
      })
    } else if (node.type === "blockquote") {
      for (const child of node.content ?? []) {
        children.push(
          new Paragraph({
            children: buildDocxRuns(child.content),
            indent: { left: 400 },
            spacing: { after: 100 },
          })
        )
      }
    } else if (node.type === "codeBlock") {
      const code = (node.content ?? []).map((c) => c.text ?? "").join("")
      children.push(
        new Paragraph({
          children: [new TextRun({ text: code, font: "Courier New", size: 20 })],
          spacing: { before: 100, after: 100 },
        })
      )
    } else if (node.type === "image") {
      const src = String(node.attrs?.src ?? "")
      const alt = String(node.attrs?.alt ?? "Image")
      const resolved = await resolveImageBytes(src)
      if (resolved) {
        const dims = resolveExportImageDimensions(node.attrs, {
          width: 420,
          height: 260,
          maxWidth: 480,
        })
        children.push(
          new Paragraph({
            alignment: resolveDocxAlignment(node.attrs?.align),
            children: [
              new ImageRun({
                data: resolved.data,
                type: resolved.type,
                transformation: { width: dims.width, height: dims.height },
              }),
            ],
            spacing: { before: 120, after: 120 },
          })
        )
      } else if (src) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `[Image: ${alt} (${src})]`, italics: true })],
            spacing: { after: 120 },
          })
        )
      }
    } else if (node.type === "table") {
      const rows = (node.content ?? []).filter((r) => r.type === "tableRow")
      if (rows.length > 0) {
        const docxRows = rows.map(
          (row, rowIdx) =>
            new TableRow({
              children: (row.content ?? []).map((cell) => {
                const isHeader = cell.type === "tableHeader" || rowIdx === 0
                const cellParagraphs = (cell.content ?? []).map(
                  (p) =>
                    new Paragraph({
                      children: buildDocxRuns(p.content),
                    })
                )
                return new TableCell({
                  children:
                    cellParagraphs.length > 0
                      ? cellParagraphs
                      : [new Paragraph("")],
                  shading: isHeader
                    ? { fill: "EEF2FF", type: ShadingType.CLEAR }
                    : undefined,
                })
              }),
            })
        )

        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: "D1D5DB" },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: "D1D5DB" },
              left: { style: BorderStyle.SINGLE, size: 1, color: "D1D5DB" },
              right: { style: BorderStyle.SINGLE, size: 1, color: "D1D5DB" },
              insideHorizontal: {
                style: BorderStyle.SINGLE,
                size: 1,
                color: "E5E7EB",
              },
              insideVertical: {
                style: BorderStyle.SINGLE,
                size: 1,
                color: "E5E7EB",
              },
            },
            rows: docxRows,
          })
        )
      }
    }
  }

  for (const node of nodes) {
    await processBlock(node)
  }

  const wordDoc = new Document({
    sections: [{ children }],
  })

  return Packer.toBuffer(wordDoc)
}

function collectPlainText(nodes: TipTapNode[] | undefined): string {
  if (!nodes) return ""
  return nodes
    .map((n) => {
      if (n.type === "text") return n.text ?? ""
      if (n.type === "hardBreak") return "\n"
      return collectPlainText(n.content)
    })
    .join("")
}

export async function exportDocumentToPdf(
  doc: DocumentDetail
): Promise<Buffer> {
  const pdf = new jsPDF({ unit: "pt", format: "a4" })
  const margin = 48
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const maxWidth = pageWidth - margin * 2
  let y = margin + 8

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      pdf.addPage()
      y = margin
    }
  }

  // Title
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(22)
  pdf.setTextColor(24, 24, 27)
  const titleLines = pdf.splitTextToSize(doc.title, maxWidth) as string[]
  ensureSpace(titleLines.length * 26 + 16)
  pdf.text(titleLines, margin, y)
  y += titleLines.length * 26 + 4

  // Metadata subtitle
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9.5)
  pdf.setTextColor(113, 113, 122)
  pdf.text(
    `Owner: ${doc.owner.name}  ·  Folder: ${doc.category}  ·  Status: ${doc.status}`,
    margin,
    y
  )
  y += 14
  pdf.setDrawColor(228, 228, 231)
  pdf.line(margin, y, pageWidth - margin, y)
  y += 20

  const nodes = normalizeDocNodes(doc)

  const renderWrappedText = (
    text: string,
    options: {
      fontSize: number
      fontStyle?: "normal" | "bold" | "italic"
      indent?: number
      align?: string
      lineHeight?: number
      color?: [number, number, number]
      linkHref?: string
    }
  ) => {
    const indent = options.indent ?? 0
    const lineHeight = options.lineHeight ?? options.fontSize * 1.45
    pdf.setFont("helvetica", options.fontStyle ?? "normal")
    pdf.setFontSize(options.fontSize)
    const color = options.color ?? [39, 39, 42]
    pdf.setTextColor(color[0], color[1], color[2])

    const availableWidth = Math.max(40, maxWidth - indent)
    const lines = pdf.splitTextToSize(text || " ", availableWidth) as string[]
    for (const line of lines) {
      ensureSpace(lineHeight)
      const pdfAlign =
        options.align === "center"
          ? "center"
          : options.align === "right"
            ? "right"
            : "left"
      const textX =
        pdfAlign === "center"
          ? margin + indent + availableWidth / 2
          : pdfAlign === "right"
            ? margin + indent + availableWidth
            : margin + indent
      if (options.linkHref) {
        pdf.textWithLink(line, margin + indent, y, { url: options.linkHref })
      } else {
        pdf.text(line, textX, y, { align: pdfAlign })
      }
      y += lineHeight
    }
  }

  for (const node of nodes) {
    if (node.type === "heading") {
      const level = Number(node.attrs?.level ?? 1)
      const fontSize = level === 1 ? 17 : level === 2 ? 14 : 12
      const indentLevel = Number(node.attrs?.indent ?? 0)
      y += 6
      renderWrappedText(collectPlainText(node.content), {
        fontSize,
        fontStyle: "bold",
        indent: indentLevel > 0 ? Math.min(6, indentLevel) * 18 : 0,
        align: typeof node.attrs?.textAlign === "string" ? node.attrs.textAlign : undefined,
        color: [24, 24, 27],
      })
      y += 4
    } else if (node.type === "paragraph") {
      const firstLink = node.content?.find((c) => hasMark(c, "link"))
      const linkHref = firstLink
        ? String(hasMark(firstLink, "link")?.attrs?.href ?? "")
        : undefined
      const text = collectPlainText(node.content)
      const indentLevel = Number(node.attrs?.indent ?? 0)
      if (text.trim()) {
        renderWrappedText(text, {
          fontSize: 11,
          indent: indentLevel > 0 ? Math.min(6, indentLevel) * 18 : 0,
          align: typeof node.attrs?.textAlign === "string" ? node.attrs.textAlign : undefined,
          color: linkHref && node.content?.length === 1 ? [79, 70, 229] : [39, 39, 42],
          linkHref:
            linkHref && node.content?.length === 1 ? linkHref : undefined,
        })
        y += 6
      }
    } else if (node.type === "bulletList" || node.type === "orderedList") {
      const items = node.content ?? []
      items.forEach((item, idx) => {
        const prefix = node.type === "orderedList" ? `${idx + 1}. ` : "• "
        const text = collectPlainText(item.content).trim()
        renderWrappedText(`${prefix}${text}`, {
          fontSize: 11,
          indent: 14,
        })
      })
      y += 6
    } else if (node.type === "blockquote") {
      const text = collectPlainText(node.content).trim()
      renderWrappedText(`“${text}”`, {
        fontSize: 11,
        fontStyle: "italic",
        indent: 16,
        color: [100, 116, 139],
      })
      y += 6
    } else if (node.type === "codeBlock") {
      const code = (node.content ?? []).map((c) => c.text ?? "").join("")
      renderWrappedText(code, {
        fontSize: 9.5,
        indent: 10,
        color: [51, 65, 85],
      })
      y += 6
    } else if (node.type === "image") {
      const src = String(node.attrs?.src ?? "")
      const alt = String(node.attrs?.alt ?? "Image")
      const resolved = await resolveImageBytes(src)
      if (resolved && resolved.type !== "gif") {
        const align = String(node.attrs?.align ?? "left")
        const dims = resolveExportImageDimensions(node.attrs, {
          width: 260,
          height: 150,
          maxWidth,
          scale: 0.65,
        })
        const finalWidth = align === "justify" ? maxWidth : dims.width
        const finalHeight =
          align === "justify"
            ? Math.round(dims.height * (maxWidth / Math.max(dims.width, 1)))
            : dims.height
        const x =
          align === "center"
            ? margin + Math.max(0, (maxWidth - finalWidth) / 2)
            : align === "right"
              ? margin + Math.max(0, maxWidth - finalWidth)
              : margin
        ensureSpace(finalHeight + 20)
        const base64 = Buffer.from(resolved.data).toString("base64")
        const imgFormat = resolved.type === "jpg" ? "JPEG" : "PNG"
        pdf.addImage(
          `data:image/${resolved.type === "jpg" ? "jpeg" : "png"};base64,${base64}`,
          imgFormat,
          x,
          y,
          finalWidth,
          finalHeight
        )
        y += finalHeight + 14
      } else if (src) {
        renderWrappedText(`[Image: ${alt}]`, {
          fontSize: 10,
          fontStyle: "italic",
          color: [100, 116, 139],
        })
        y += 4
      }
    } else if (node.type === "table") {
      const rows = (node.content ?? []).filter((r) => r.type === "tableRow")
      if (rows.length > 0) {
        const colCount = Math.max(
          ...rows.map((r) => (r.content ?? []).length),
          1
        )
        const colWidth = maxWidth / colCount

        for (let rIdx = 0; rIdx < rows.length; rIdx++) {
          const cells = rows[rIdx].content ?? []
          const cellLines = cells.map((cell) => {
            const text = collectPlainText(cell.content).trim() || " "
            return pdf.splitTextToSize(text, colWidth - 12) as string[]
          })
          const maxLines = Math.max(...cellLines.map((l) => l.length), 1)
          const rowHeight = maxLines * 14 + 12

          ensureSpace(rowHeight + 4)

          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const x = margin + cIdx * colWidth
            const isHeader = rIdx === 0 || cells[cIdx]?.type === "tableHeader"
            if (isHeader) {
              pdf.setFillColor(238, 242, 255)
              pdf.rect(x, y, colWidth, rowHeight, "FD")
            } else {
              pdf.setDrawColor(212, 212, 216)
              pdf.rect(x, y, colWidth, rowHeight, "S")
            }
            pdf.setFont("helvetica", isHeader ? "bold" : "normal")
            pdf.setFontSize(9.5)
            pdf.setTextColor(24, 24, 27)
            pdf.text(cellLines[cIdx] ?? [" "], x + 6, y + 14)
          }
          y += rowHeight
        }
        y += 12
      }
    }
  }

  return Buffer.from(pdf.output("arraybuffer"))
}

export async function exportDocument(
  doc: DocumentDetail,
  format: ExportFormat
): Promise<{
  buffer: Buffer
  contentType: string
  fileName: string
}> {
  if (format === "md") {
    return {
      buffer: exportDocumentToMarkdown(doc),
      contentType: "text/markdown; charset=utf-8",
      fileName: toSafeFilename(doc.title, "md"),
    }
  }

  if (format === "docx") {
    return {
      buffer: await exportDocumentToDocx(doc),
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      fileName: toSafeFilename(doc.title, "docx"),
    }
  }

  return {
    buffer: await exportDocumentToPdf(doc),
    contentType: "application/pdf",
    fileName: toSafeFilename(doc.title, "pdf"),
  }
}
