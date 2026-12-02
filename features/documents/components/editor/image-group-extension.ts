import { mergeAttributes, Node } from "@tiptap/core"
import type { Node as PMNode } from "@tiptap/pm/model"
import {
  NodeSelection,
  Plugin,
  PluginKey,
  TextSelection,
} from "@tiptap/pm/state"
import { ReactNodeViewRenderer } from "@tiptap/react"

import { ImageGroupView } from "./image-group-view"

const MAX_GROUP_IMAGES = 4
const imageGroupNormalizeKey = new PluginKey("imageGroupNormalize")

function extractGroupImages(node: PMNode): PMNode[] {
  if (node.type.name === "image") {
    return [node]
  }
  if (node.type.name === "imageGroup") {
    const images: PMNode[] = []
    node.forEach((child) => {
      if (child.type.name === "image") {
        images.push(child)
      }
    })
    return images
  }
  return []
}

function isImageFamily(node: PMNode): boolean {
  return node.type.name === "image" || node.type.name === "imageGroup"
}

export const ImageGroup = Node.create({
  name: "imageGroup",
  group: "block",
  content: "image+",
  isolating: true,
  defining: true,

  addAttributes() {
    return {
      layout: {
        default: "auto",
        parseHTML: (element) =>
          element.getAttribute("data-layout") === "stack" ? "stack" : "auto",
        renderHTML: (attributes) => ({
          "data-layout": attributes.layout === "stack" ? "stack" : "auto",
        }),
      },
    }
  },

  parseHTML() {
    return [{ tag: "div[data-image-group]" }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes({ "data-image-group": "" }, HTMLAttributes),
      0,
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageGroupView)
  },

  addKeyboardShortcuts() {
    return {
      Enter: () => {
        const { selection } = this.editor.state
        if (
          selection instanceof NodeSelection &&
          selection.node.type.name === this.name
        ) {
          const afterPos = selection.to
          return this.editor
            .chain()
            .insertContentAt(afterPos, { type: "paragraph" })
            .setTextSelection(afterPos + 1)
            .run()
        }
        return false
      },
    }
  },

  addProseMirrorPlugins() {
    const imageGroupType = this.type

    return [
      new Plugin({
        key: imageGroupNormalizeKey,
        appendTransaction(transactions, _oldState, newState) {
          if (!transactions.some((tr) => tr.docChanged)) {
            return null
          }

          const tr = newState.tr
          const { doc } = newState
          const topLevel: Array<{ node: PMNode; pos: number }> = []

          doc.forEach((child, offset) => {
            topLevel.push({ node: child, pos: offset })
          })

          for (const { node, pos } of topLevel) {
            if (node.type.name !== "imageGroup") continue

            if (node.childCount === 0) {
              tr.delete(pos, pos + node.nodeSize)
              return tr
            }

            if (node.childCount === 1 && node.firstChild) {
              tr.replaceWith(pos, pos + node.nodeSize, node.firstChild)
              return tr
            }

            if (node.childCount > MAX_GROUP_IMAGES) {
              const allImages = extractGroupImages(node)
              const replacement: PMNode[] = []
              for (let i = 0; i < allImages.length; i += MAX_GROUP_IMAGES) {
                const slice = allImages.slice(i, i + MAX_GROUP_IMAGES)
                if (slice.length === 1) {
                  replacement.push(slice[0])
                } else {
                  replacement.push(
                    imageGroupType.create(
                      { layout: i === 0 ? node.attrs.layout : "auto" },
                      slice
                    )
                  )
                }
              }
              tr.replaceWith(pos, pos + node.nodeSize, replacement)
              return tr
            }
          }

          for (let i = 0; i < topLevel.length - 1; i++) {
            const current = topLevel[i]
            const next = topLevel[i + 1]

            if (!isImageFamily(current.node) || !isImageFamily(next.node)) {
              continue
            }

            const currentImages = extractGroupImages(current.node)
            if (currentImages.length >= MAX_GROUP_IMAGES) {
              continue
            }

            const nextImages = extractGroupImages(next.node)
            if (nextImages.length === 0) {
              continue
            }

            const capacity = MAX_GROUP_IMAGES - currentImages.length
            const merged = [...currentImages, ...nextImages.slice(0, capacity)]
            const remaining = nextImages.slice(capacity)

            const preferredLayout =
              current.node.type.name === "imageGroup"
                ? current.node.attrs.layout
                : "auto"

            const replacement: PMNode[] = [
              imageGroupType.create({ layout: preferredLayout }, merged),
            ]

            if (remaining.length === 1) {
              replacement.push(remaining[0])
            } else if (remaining.length >= 2) {
              replacement.push(
                imageGroupType.create({ layout: "auto" }, remaining)
              )
            }

            const replaceFrom = current.pos
            const replaceTo = next.pos + next.node.nodeSize
            tr.replaceWith(replaceFrom, replaceTo, replacement)

            if (newState.selection instanceof TextSelection) {
              const targetPos = Math.min(
                tr.doc.content.size,
                replaceFrom + replacement[0].nodeSize
              )
              try {
                tr.setSelection(TextSelection.near(tr.doc.resolve(targetPos)))
              } catch {
                // Keep default mapped selection if resolve fails
              }
            }

            return tr
          }

          return null
        },
      }),
    ]
  },
})
