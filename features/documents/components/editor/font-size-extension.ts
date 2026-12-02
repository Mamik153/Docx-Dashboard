import { Mark, mergeAttributes } from "@tiptap/core"

const MIN_FONT_SIZE_PX = 10
const MAX_FONT_SIZE_PX = 72

export const FONT_SIZE_PRESETS = [
  12, 14, 16, 18, 20, 24, 28, 32, 36, 48,
] as const

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    fontSize: {
      setFontSize: (size: number) => ReturnType
      unsetFontSize: () => ReturnType
    }
  }
}

export function normalizeFontSizePx(
  raw: string | number | null | undefined
): number | null {
  if (raw === null || raw === undefined) return null
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw <= 0) return null
    return Math.min(
      MAX_FONT_SIZE_PX,
      Math.max(MIN_FONT_SIZE_PX, Math.round(raw))
    )
  }
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) return null
  const ptMatch = /^(\d+(?:\.\d+)?)\s*pt$/.exec(trimmed)
  if (ptMatch) {
    const px = Math.round((Number.parseFloat(ptMatch[1]) * 96) / 72)
    return Math.min(MAX_FONT_SIZE_PX, Math.max(MIN_FONT_SIZE_PX, px))
  }
  const pxMatch = /^(\d+(?:\.\d+)?)(?:\s*px)?$/.exec(trimmed)
  if (pxMatch) {
    const px = Math.round(Number.parseFloat(pxMatch[1]))
    return Math.min(MAX_FONT_SIZE_PX, Math.max(MIN_FONT_SIZE_PX, px))
  }
  return null
}

export const FontSize = Mark.create({
  name: "fontSize",

  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: (element) => {
          const dataSize = element.getAttribute("data-font-size")
          if (dataSize) {
            return normalizeFontSizePx(dataSize)
          }
          if (element instanceof HTMLElement && element.style.fontSize) {
            return normalizeFontSizePx(element.style.fontSize)
          }
          return null
        },
        renderHTML: (attributes) => {
          const size = normalizeFontSizePx(attributes.size)
          if (!size) return {}
          return {
            "data-font-size": String(size),
            style: `font-size: ${size}px`,
          }
        },
      },
    }
  },

  parseHTML() {
    return [
      { tag: "span[data-font-size]" },
      {
        tag: "span[style]",
        getAttrs: (element) => {
          if (!(element instanceof HTMLElement)) return false
          return normalizeFontSizePx(element.style.fontSize) ? null : false
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), 0]
  },

  addCommands() {
    return {
      setFontSize:
        (size) =>
        ({ commands }) => {
          const normalized = normalizeFontSizePx(size)
          if (!normalized) {
            return commands.unsetMark(this.name)
          }
          return commands.setMark(this.name, { size: normalized })
        },
      unsetFontSize:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name)
        },
    }
  },
})
