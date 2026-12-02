import { Extension, type Editor } from "@tiptap/core"

export type ContentAlign = "left" | "center" | "right" | "justify"

const ALIGNABLE_TEXT_TYPES = ["paragraph", "heading", "blockquote"] as const
const VALID_ALIGNS = new Set<ContentAlign>([
  "left",
  "center",
  "right",
  "justify",
])
const MAX_INDENT = 6

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    alignIndent: {
      setContentAlign: (align: ContentAlign) => ReturnType
      increaseIndent: () => ReturnType
      decreaseIndent: () => ReturnType
    }
  }
}

export function isValidAlign(value: unknown): value is ContentAlign {
  return typeof value === "string" && VALID_ALIGNS.has(value as ContentAlign)
}

export function getActiveContentAlign(editor: Editor | null): ContentAlign {
  if (!editor) return "left"
  if (editor.isActive("image")) {
    const imgAlign = editor.getAttributes("image").align
    return isValidAlign(imgAlign) ? imgAlign : "left"
  }
  for (const typeName of ALIGNABLE_TEXT_TYPES) {
    if (editor.isActive(typeName)) {
      const textAlign = editor.getAttributes(typeName).textAlign
      if (isValidAlign(textAlign)) return textAlign
    }
  }
  return "left"
}

export const AlignIndent = Extension.create({
  name: "alignIndent",

  addGlobalAttributes() {
    return [
      {
        types: [...ALIGNABLE_TEXT_TYPES],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => {
              const raw =
                element.getAttribute("data-align") || element.style.textAlign
              return isValidAlign(raw) ? raw : null
            },
            renderHTML: (attributes) =>
              isValidAlign(attributes.textAlign)
                ? { "data-align": attributes.textAlign }
                : {},
          },
          indent: {
            default: 0,
            parseHTML: (element) => {
              const raw = element.getAttribute("data-indent")
              if (!raw) return 0
              const parsed = Number.parseInt(raw, 10)
              if (!Number.isFinite(parsed) || parsed <= 0) return 0
              return Math.min(MAX_INDENT, parsed)
            },
            renderHTML: (attributes) =>
              typeof attributes.indent === "number" && attributes.indent > 0
                ? { "data-indent": String(attributes.indent) }
                : {},
          },
        },
      },
    ]
  },

  addCommands() {
    return {
      setContentAlign:
        (align) =>
        ({ editor, commands, state, tr, dispatch }) => {
          if (editor.isActive("image")) {
            return commands.updateAttributes("image", {
              align,
              ...(align === "justify" ? { width: null, height: null } : {}),
            })
          }

          let changed = false
          const { from, to } = state.selection
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (
              ALIGNABLE_TEXT_TYPES.includes(
                node.type.name as (typeof ALIGNABLE_TEXT_TYPES)[number]
              )
            ) {
              const nextAlign = align === "left" ? null : align
              if (node.attrs.textAlign !== nextAlign) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  textAlign: nextAlign,
                })
                changed = true
              }
              return false
            }
            return true
          })

          if (changed && dispatch) {
            dispatch(tr)
          }
          return changed
        },

      increaseIndent:
        () =>
        ({ editor, state, tr, dispatch }) => {
          if (editor.isActive("listItem")) {
            return editor.commands.sinkListItem("listItem")
          }

          let changed = false
          const { from, to } = state.selection
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (
              ALIGNABLE_TEXT_TYPES.includes(
                node.type.name as (typeof ALIGNABLE_TEXT_TYPES)[number]
              )
            ) {
              const current =
                typeof node.attrs.indent === "number" ? node.attrs.indent : 0
              if (current < MAX_INDENT) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  indent: current + 1,
                })
                changed = true
              }
              return false
            }
            return true
          })

          if (changed && dispatch) {
            dispatch(tr)
          }
          return changed
        },

      decreaseIndent:
        () =>
        ({ editor, state, tr, dispatch }) => {
          if (editor.isActive("listItem")) {
            return editor.commands.liftListItem("listItem")
          }

          let changed = false
          const { from, to } = state.selection
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (
              ALIGNABLE_TEXT_TYPES.includes(
                node.type.name as (typeof ALIGNABLE_TEXT_TYPES)[number]
              )
            ) {
              const current =
                typeof node.attrs.indent === "number" ? node.attrs.indent : 0
              if (current > 0) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  indent: current - 1,
                })
                changed = true
              }
              return false
            }
            return true
          })

          if (changed && dispatch) {
            dispatch(tr)
          }
          return changed
        },
    }
  },

  addKeyboardShortcuts() {
    return {
      "Mod-]": () => this.editor.commands.increaseIndent(),
      "Mod-[": () => this.editor.commands.decreaseIndent(),
      "Mod-Shift-l": () => this.editor.commands.setContentAlign("left"),
      "Mod-Shift-e": () => this.editor.commands.setContentAlign("center"),
      "Mod-Shift-r": () => this.editor.commands.setContentAlign("right"),
      "Mod-Shift-j": () => this.editor.commands.setContentAlign("justify"),
    }
  },
})
