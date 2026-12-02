import JSZip from "jszip"

type DocxAlign = "left" | "center" | "right" | "justify"

interface ParsedDocxStyle {
  styleId: string
  basedOn: string | null
  fontSizePt: number | null
  alignment: DocxAlign | null
  indentTwips: number | null
}

export interface ResolvedDocxStyle {
  fontSizePt: number | null
  alignment: DocxAlign | null
  indentLevel: number
}

interface MammothNode {
  type?: string
  styleId?: string | null
  styleName?: string | null
  alignment?: string | null
  numbering?: unknown
  indent?: { start?: string | null }
  fontSize?: number | null
  children?: MammothNode[]
}

export function normalizeDocxAlign(
  raw: string | null | undefined
): DocxAlign | null {
  if (!raw) return null
  const lower = raw.toLowerCase()
  if (lower === "center") return "center"
  if (lower === "right" || lower === "end") return "right"
  if (lower === "both" || lower === "distribute" || lower === "justify") {
    return "justify"
  }
  if (lower === "left" || lower === "start") return "left"
  return null
}

function getAttr(attrs: string, name: string): string | null {
  const match = new RegExp(`${name}="([^"]+)"`).exec(attrs)
  return match ? match[1] : null
}

export async function extractDocxStyles(
  buffer: Buffer
): Promise<Map<string, ResolvedDocxStyle>> {
  const resolved = new Map<string, ResolvedDocxStyle>()
  try {
    const zip = await JSZip.loadAsync(buffer)
    const stylesFile = zip.file("word/styles.xml")
    if (!stylesFile) return resolved
    const xml = await stylesFile.async("string")

    const rawStyles = new Map<string, ParsedDocxStyle>()
    const styleRegex = /<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g
    let match: RegExpExecArray | null

    while ((match = styleRegex.exec(xml)) !== null) {
      const attrs = match[1]
      const body = match[2]
      const styleId = getAttr(attrs, "w:styleId")
      if (!styleId) continue

      const basedOnMatch = /<w:basedOn\b[^>]*w:val="([^"]+)"/.exec(body)
      const szMatch = /<w:sz\b[^>]*w:val="(\d+)"/.exec(body)
      const jcMatch = /<w:jc\b[^>]*w:val="([^"]+)"/.exec(body)
      const indMatch = /<w:ind\b[^>]*w:(?:start|left)="(\d+)"/.exec(body)

      rawStyles.set(styleId, {
        styleId,
        basedOn: basedOnMatch ? basedOnMatch[1] : null,
        fontSizePt: szMatch ? Number.parseInt(szMatch[1], 10) / 2 : null,
        alignment: jcMatch ? normalizeDocxAlign(jcMatch[1]) : null,
        indentTwips: indMatch ? Number.parseInt(indMatch[1], 10) : null,
      })
    }

    const resolveChain = (
      id: string,
      visited = new Set<string>()
    ): ResolvedDocxStyle => {
      const cached = resolved.get(id)
      if (cached) return cached
      if (visited.has(id)) {
        return { fontSizePt: null, alignment: null, indentLevel: 0 }
      }
      visited.add(id)

      const entry = rawStyles.get(id)
      if (!entry) {
        return { fontSizePt: null, alignment: null, indentLevel: 0 }
      }

      const base = entry.basedOn
        ? resolveChain(entry.basedOn, visited)
        : { fontSizePt: null, alignment: null, indentLevel: 0 }

      const indentTwips = entry.indentTwips ?? 0
      const indentLevel =
        indentTwips > 0
          ? Math.min(6, Math.round(indentTwips / 720))
          : base.indentLevel

      const out: ResolvedDocxStyle = {
        fontSizePt: entry.fontSizePt ?? base.fontSizePt,
        alignment: entry.alignment ?? base.alignment,
        indentLevel,
      }
      resolved.set(id, out)
      return out
    }

    for (const id of rawStyles.keys()) {
      resolveChain(id)
    }
  } catch {
    return resolved
  }
  return resolved
}

export function buildDocxStyleMap(): string[] {
  const rules: string[] = ["u => u", "strike => s"]

  for (let px = 10; px <= 72; px++) {
    rules.push(`r.ajaia-fs-${px} => span.ajaia-fs-${px}`)
  }

  const tags = ["p", "h1", "h2", "h3"] as const
  const aligns = ["none", "left", "center", "right", "justify"] as const

  for (const tag of tags) {
    for (const align of aligns) {
      for (let indent = 0; indent <= 6; indent++) {
        if (align === "none" && indent === 0) continue
        const classes: string[] = []
        if (align !== "none") classes.push(`ajaia-align-${align}`)
        if (indent > 0) classes.push(`ajaia-indent-${indent}`)
        const id = `ajaia-${tag}-${align}-${indent}`
        rules.push(`p.${id} => ${tag}.${classes.join(".")}:fresh`)
      }
    }
  }

  return rules
}

function resolveHeadingTag(
  styleId: string | null | undefined,
  styleName: string | null | undefined
): "p" | "h1" | "h2" | "h3" {
  const combined = `${styleId ?? ""} ${styleName ?? ""}`.toLowerCase()
  if (
    combined.includes("heading 1") ||
    combined.includes("heading1") ||
    combined.includes("title")
  ) {
    return "h1"
  }
  if (
    combined.includes("heading 2") ||
    combined.includes("heading2") ||
    combined.includes("subtitle")
  ) {
    return "h2"
  }
  if (combined.includes("heading 3") || combined.includes("heading3")) {
    return "h3"
  }
  return "p"
}

export function createDocxTransform(styles: Map<string, ResolvedDocxStyle>) {
  const walk = (
    node: MammothNode,
    inheritedFontSizePt: number | null,
    isHeadingParagraph: boolean
  ): MammothNode => {
    if (node.type === "paragraph") {
      const styleInfo = node.styleId ? styles.get(node.styleId) : undefined
      const tag = resolveHeadingTag(node.styleId, node.styleName)
      const isHeading = tag !== "p"
      const alignment =
        normalizeDocxAlign(node.alignment) ?? styleInfo?.alignment ?? null
      const rawIndent = Number(node.indent?.start ?? 0)
      const indentLevel =
        Number.isFinite(rawIndent) && rawIndent > 0
          ? Math.min(6, Math.round(rawIndent / 720))
          : (styleInfo?.indentLevel ?? 0)

      if (!node.numbering && (alignment !== null || indentLevel > 0)) {
        node.styleId = `ajaia-${tag}-${alignment ?? "none"}-${indentLevel}`
      }

      const nextInherited = styleInfo?.fontSizePt ?? null
      if (Array.isArray(node.children)) {
        node.children = node.children.map((child) =>
          walk(child, nextInherited, isHeading)
        )
      }
      return node
    }

    if (node.type === "run") {
      const runStyle = node.styleId ? styles.get(node.styleId) : undefined
      const explicitPt = node.fontSize ?? runStyle?.fontSizePt ?? null
      const pt = explicitPt ?? (isHeadingParagraph ? null : inheritedFontSizePt)

      if (pt !== null && Number.isFinite(pt) && pt > 0) {
        const px = Math.min(72, Math.max(10, Math.round((pt * 96) / 72)))
        node.styleId = `ajaia-fs-${px}`
      }

      if (Array.isArray(node.children)) {
        node.children = node.children.map((child) =>
          walk(child, inheritedFontSizePt, isHeadingParagraph)
        )
      }
      return node
    }

    if (Array.isArray(node.children)) {
      node.children = node.children.map((child) =>
        walk(child, inheritedFontSizePt, isHeadingParagraph)
      )
    }
    return node
  }

  return (document: MammothNode) => walk(document, null, false)
}
