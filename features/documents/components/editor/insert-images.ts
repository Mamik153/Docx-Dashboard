import type { Editor } from "@tiptap/react"
import { NodeSelection } from "@tiptap/pm/state"

export interface InsertImageInput {
  src: string
  alt?: string
  title?: string
}

/**
 * Inserts one or more images sequentially while grouping cleanly with an
 * immediately preceding image or imageGroup (< 4 images) when the cursor sits
 * in an empty trailing paragraph or directly on a selected image/group.
 */
export function insertImagesSmartly(
  editor: Editor,
  images: InsertImageInput[]
) {
  if (images.length === 0) return

  const nodes = images.map((attrs) => ({
    type: "image",
    attrs,
  }))

  const { state } = editor
  const { selection } = state

  if (
    selection instanceof NodeSelection &&
    (selection.node.type.name === "image" ||
      selection.node.type.name === "imageGroup")
  ) {
    editor.chain().focus().insertContentAt(selection.to, nodes).run()
    return
  }

  const { $from } = selection
  if (
    selection.empty &&
    $from.depth === 1 &&
    $from.parent.type.name === "paragraph" &&
    $from.parent.content.size === 0
  ) {
    const indexInDoc = $from.index(0)
    if (indexInDoc > 0) {
      const prevNode = state.doc.child(indexInDoc - 1)
      const prevCount =
        prevNode.type.name === "image"
          ? 1
          : prevNode.type.name === "imageGroup"
            ? prevNode.childCount
            : 0
      if (prevCount > 0 && prevCount < 4) {
        editor
          .chain()
          .focus()
          .insertContentAt({ from: $from.before(1), to: $from.after(1) }, nodes)
          .run()
        return
      }
    }
  }

  editor.chain().focus().insertContent(nodes).run()
}
