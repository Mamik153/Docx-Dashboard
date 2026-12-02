import Image from "@tiptap/extension-image"
import { ReactNodeViewRenderer } from "@tiptap/react"

import { isValidAlign } from "./align-indent-extension"
import { ResizableImageView } from "./resizable-image-view"

function parseDimensionAttr(
  rawAttr: string | null,
  styleValue: string
): number | null {
  if (rawAttr) {
    const parsed = Number.parseInt(rawAttr, 10)
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed
    }
  }
  if (styleValue.endsWith("px")) {
    const parsed = Number.parseInt(styleValue, 10)
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed
    }
  }
  return null
}

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) =>
          parseDimensionAttr(
            element.getAttribute("width"),
            element.style.width
          ),
        renderHTML: (attributes) =>
          attributes.width ? { width: String(attributes.width) } : {},
      },
      height: {
        default: null,
        parseHTML: (element) =>
          parseDimensionAttr(
            element.getAttribute("height"),
            element.style.height
          ),
        renderHTML: (attributes) =>
          attributes.height ? { height: String(attributes.height) } : {},
      },
      align: {
        default: "left",
        parseHTML: (element) => {
          const raw = element.getAttribute("data-align")
          return isValidAlign(raw) ? raw : "left"
        },
        renderHTML: (attributes) =>
          isValidAlign(attributes.align) && attributes.align !== "left"
            ? { "data-align": attributes.align }
            : {},
      },
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView)
  },
})
