"use client"

import { useEffect, useRef, useState } from "react"
import {
  NodeViewContent,
  NodeViewWrapper,
  type NodeViewProps,
} from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Grid2x2Icon,
  Layout2RowIcon,
  LayoutPanelLeftIcon,
  LayoutTwoColumnIcon,
  Unlink01Icon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import {
  computeGroupEffectiveLayout,
  type GroupEffectiveLayout,
} from "./image-group-layout"

const LAYOUT_BADGE_META: Record<
  GroupEffectiveLayout,
  { label: string; icon: typeof LayoutTwoColumnIcon }
> = {
  stack: { label: "Stacked", icon: Layout2RowIcon },
  duo: { label: "2-up row", icon: LayoutTwoColumnIcon },
  trio: { label: "3-image layout", icon: LayoutPanelLeftIcon },
  quad: { label: "2×2 grid", icon: Grid2x2Icon },
}

export function ImageGroupView({
  node,
  editor,
  updateAttributes,
  getPos,
  selected,
}: NodeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(680)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth)
      }
    }
    updateWidth()

    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const isEditable = editor.isEditable
  const count = node.childCount
  const storedLayout = node.attrs.layout === "stack" ? "stack" : "auto"
  const childWidths = Array.from({ length: count }, (_, idx) => {
    const w = node.child(idx).attrs.width
    return typeof w === "number" && w > 0 ? w : null
  })

  const effectiveLayout = computeGroupEffectiveLayout({
    count,
    storedLayout,
    containerWidth,
    childWidths,
  })

  const badgeMeta = LAYOUT_BADGE_META[effectiveLayout]

  function handleToggleStack() {
    updateAttributes({
      layout: storedLayout === "stack" ? "auto" : "stack",
    })
  }

  function handleSeparateImages() {
    const pos = getPos()
    if (typeof pos !== "number") return

    const paragraphType = editor.state.schema.nodes.paragraph
    if (!paragraphType) return

    const separated: Array<Record<string, unknown>> = []
    node.forEach((child, _offset, idx) => {
      if (idx > 0) {
        separated.push({ type: "paragraph" })
      }
      separated.push({
        type: "image",
        attrs: { ...child.attrs },
      })
    })

    editor
      .chain()
      .focus()
      .insertContentAt({ from: pos, to: pos + node.nodeSize }, separated)
      .run()
  }

  return (
    <NodeViewWrapper as="div" className="my-4">
      <div
        ref={containerRef}
        data-layout={effectiveLayout}
        data-count={count}
        className={cn(
          "ajaia-image-group group/imggroup relative rounded-2xl transition-all duration-150",
          isEditable &&
            selected &&
            "ring-2 ring-primary/45 ring-offset-4 ring-offset-background"
        )}
      >
        {isEditable && (
          <div
            contentEditable={false}
            className="mb-2 flex items-center justify-between gap-2 opacity-0 transition-opacity duration-150 group-focus-within/imggroup:opacity-100 group-hover/imggroup:opacity-100"
          >
            <span className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <HugeiconsIcon
                icon={badgeMeta.icon}
                strokeWidth={2}
                className="size-3"
              />
              <span>{badgeMeta.label}</span>
            </span>

            <div className="flex items-center gap-1 rounded-lg border bg-popover/95 p-0.5 text-[11px] shadow-xs">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleToggleStack}
                className={cn(
                  "rounded-md px-2 py-0.5 font-medium transition-colors hover:bg-accent",
                  storedLayout === "stack"
                    ? "bg-primary/15 text-primary"
                    : "text-foreground"
                )}
              >
                {storedLayout === "stack" ? "Auto grid" : "Stack"}
              </button>
              <button
                type="button"
                title="Separate into individual images"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleSeparateImages}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <HugeiconsIcon
                  icon={Unlink01Icon}
                  strokeWidth={2}
                  className="size-3"
                />
                <span>Separate</span>
              </button>
            </div>
          </div>
        )}

        <NodeViewContent className="ajaia-image-group-content" />
      </div>
    </NodeViewWrapper>
  )
}
