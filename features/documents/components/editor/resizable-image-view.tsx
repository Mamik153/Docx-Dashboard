"use client"

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Delete02Icon,
  RefreshIcon,
  TextAlignCenterIcon,
  TextAlignJustifyCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { isValidAlign, type ContentAlign } from "./align-indent-extension"

type ResizeDirection =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "left"
  | "right"

const MIN_IMAGE_WIDTH = 80
const DEFAULT_FALLBACK_CONTAINER_WIDTH = 680
const SIZE_PRESETS = [
  { label: "25%", ratio: 0.25 },
  { label: "50%", ratio: 0.5 },
  { label: "75%", ratio: 0.75 },
  { label: "100%", ratio: 1 },
] as const

const ALIGN_BUTTONS: Array<{
  value: ContentAlign
  label: string
  icon: typeof TextAlignLeftIcon
}> = [
  { value: "left", label: "Left align", icon: TextAlignLeftIcon },
  { value: "center", label: "Center align", icon: TextAlignCenterIcon },
  { value: "right", label: "Right align", icon: TextAlignRightIcon },
  { value: "justify", label: "Justify (Full width)", icon: TextAlignJustifyCenterIcon },
]

const ALIGN_WRAPPER_CLASS: Record<ContentAlign, string> = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
  justify: "justify-stretch",
}

const HANDLE_STYLES: Record<ResizeDirection, string> = {
  "top-left": "-top-1.5 -start-1.5 size-3 cursor-nwse-resize rounded-full",
  "top-right": "-top-1.5 -end-1.5 size-3 cursor-nesw-resize rounded-full",
  "bottom-left": "-bottom-1.5 -start-1.5 size-3 cursor-nesw-resize rounded-full",
  "bottom-right": "-bottom-1.5 -end-1.5 size-3 cursor-nwse-resize rounded-full",
  left: "top-1/2 -start-1.5 h-7 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full",
  right: "top-1/2 -end-1.5 h-7 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full",
}

const HANDLE_DIRECTIONS: ResizeDirection[] = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "left",
  "right",
]

export function ResizableImageView({
  node,
  updateAttributes,
  deleteNode,
  selected,
  editor,
  getPos,
}: NodeViewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const cleanupDragRef = useRef<(() => void) | null>(null)

  const [resizingWidth, setResizingWidth] = useState<number | null>(null)
  const [naturalSize, setNaturalSize] = useState<{
    width: number
    height: number
  } | null>(null)

  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNaturalSize({
        width: img.naturalWidth,
        height: img.naturalHeight,
      })
    }
    return () => {
      cleanupDragRef.current?.()
    }
  }, [])

  const isEditable = editor.isEditable
  const src = String(node.attrs.src ?? "")
  const alt = typeof node.attrs.alt === "string" ? node.attrs.alt : ""
  const title = typeof node.attrs.title === "string" ? node.attrs.title : undefined
  const align: ContentAlign = isValidAlign(node.attrs.align)
    ? node.attrs.align
    : "left"
  const savedWidth =
    typeof node.attrs.width === "number" && node.attrs.width > 0
      ? node.attrs.width
      : null
  const savedHeight =
    typeof node.attrs.height === "number" && node.attrs.height > 0
      ? node.attrs.height
      : null

  const displayWidth = resizingWidth ?? savedWidth

  const aspectRatio =
    naturalSize && naturalSize.height > 0
      ? naturalSize.width / naturalSize.height
      : savedWidth && savedHeight
        ? savedWidth / savedHeight
        : 16 / 9

  function getContainerMaxWidth(): number {
    const proseMirror = wrapperRef.current?.closest(".ProseMirror")
    if (proseMirror instanceof HTMLElement && proseMirror.clientWidth > 0) {
      return Math.max(MIN_IMAGE_WIDTH, proseMirror.clientWidth)
    }
    return DEFAULT_FALLBACK_CONTAINER_WIDTH
  }

  function selectThisNode() {
    if (!isEditable) return
    const pos = getPos()
    if (typeof pos === "number") {
      editor.commands.setNodeSelection(pos)
    }
  }

  function commitWidth(nextWidth: number | null) {
    if (nextWidth === null) {
      updateAttributes({ width: null, height: null })
      return
    }
    const clampedWidth = Math.round(Math.max(MIN_IMAGE_WIDTH, nextWidth))
    const nextHeight = Math.round(clampedWidth / aspectRatio)
    updateAttributes({
      width: clampedWidth,
      height: nextHeight,
      ...(align === "justify" ? { align: "left" } : {}),
    })
  }

  function handlePresetClick(ratio: number) {
    const maxWidth = getContainerMaxWidth()
    commitWidth(Math.round(maxWidth * ratio))
  }

  function handleAlignClick(nextAlign: ContentAlign) {
    updateAttributes({
      align: nextAlign,
      ...(nextAlign === "justify" ? { width: null, height: null } : {}),
    })
  }

  function handleResizeStart(
    e: ReactPointerEvent<HTMLButtonElement>,
    direction: ResizeDirection
  ) {
    if (!isEditable) return
    e.preventDefault()
    e.stopPropagation()

    cleanupDragRef.current?.()
    selectThisNode()

    const currentRectWidth =
      imgRef.current?.getBoundingClientRect().width ?? savedWidth ?? 320
    const maxWidth = getContainerMaxWidth()
    const startX = e.clientX
    const startWidth = currentRectWidth
    const isLeftHandle = direction.includes("left")
    let latestWidth = Math.round(startWidth)

    setResizingWidth(latestWidth)

    function onPointerMove(moveEvent: PointerEvent) {
      const rawDelta = moveEvent.clientX - startX
      const signedDelta = isLeftHandle ? -rawDelta : rawDelta
      latestWidth = Math.round(
        Math.min(maxWidth, Math.max(MIN_IMAGE_WIDTH, startWidth + signedDelta))
      )
      setResizingWidth(latestWidth)
    }

    function onPointerEnd() {
      cleanupDrag()
      setResizingWidth(null)
      commitWidth(latestWidth)
    }

    function cleanupDrag() {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerEnd)
      window.removeEventListener("pointercancel", onPointerEnd)
      cleanupDragRef.current = null
    }

    cleanupDragRef.current = cleanupDrag
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerEnd)
    window.addEventListener("pointercancel", onPointerEnd)
  }

  const previewHeight = displayWidth
    ? Math.round(displayWidth / aspectRatio)
    : null

  return (
    <NodeViewWrapper
      as="div"
      className={cn("ajaia-image-node my-4 flex", ALIGN_WRAPPER_CLASS[align])}
    >
      <div
        ref={wrapperRef}
        onClick={selectThisNode}
        className={cn(
          "group relative inline-block max-w-full select-none rounded-2xl transition-shadow duration-150",
          align === "justify" && resizingWidth === null && "w-full",
          isEditable && "cursor-pointer",
          isEditable &&
            selected &&
            "ring-2 ring-primary ring-offset-2 ring-offset-background",
          isEditable &&
            !selected &&
            "hover:ring-2 hover:ring-primary/35 hover:ring-offset-2 hover:ring-offset-background"
        )}
        style={{
          width:
            resizingWidth !== null
              ? `${resizingWidth}px`
              : align === "justify"
                ? "100%"
                : displayWidth
                  ? `${displayWidth}px`
                  : undefined,
        }}
      >
        {isEditable && selected && resizingWidth === null && (
          <div
            contentEditable={false}
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in absolute start-2.5 top-2.5 z-20 flex w-max max-w-[calc(100vw-4rem)] flex-wrap items-center gap-0.5 rounded-xl border bg-popover/95 p-1 text-xs shadow-md backdrop-blur-sm"
          >
            {SIZE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handlePresetClick(preset.ratio)}
                className="rounded-lg px-2 py-1 font-medium text-foreground transition-colors hover:bg-accent"
              >
                {preset.label}
              </button>
            ))}
            <span className="mx-0.5 h-3.5 w-px bg-border" />
            {ALIGN_BUTTONS.map((btn) => (
              <button
                key={btn.value}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleAlignClick(btn.value)}
                className={cn(
                  "rounded-lg p-1 transition-colors hover:bg-accent",
                  align === btn.value
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <HugeiconsIcon
                  icon={btn.icon}
                  strokeWidth={2}
                  className="size-3.5"
                />
              </button>
            ))}
            {displayWidth !== null && (
              <>
                <span className="mx-0.5 h-3.5 w-px bg-border" />
                <span className="px-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {displayWidth}px
                </span>
              </>
            )}
            <span className="mx-0.5 h-3.5 w-px bg-border" />
            <button
              type="button"
              title="Reset to original size"
              aria-label="Reset image size"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commitWidth(null)}
              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <HugeiconsIcon
                icon={RefreshIcon}
                strokeWidth={2}
                className="size-3.5"
              />
            </button>
            <button
              type="button"
              title="Remove image"
              aria-label="Remove image"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => deleteNode()}
              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <HugeiconsIcon
                icon={Delete02Icon}
                strokeWidth={2}
                className="size-3.5"
              />
            </button>
          </div>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          title={title}
          draggable={false}
          onLoad={(e) => {
            const target = e.currentTarget
            if (target.naturalWidth > 0 && target.naturalHeight > 0) {
              setNaturalSize({
                width: target.naturalWidth,
                height: target.naturalHeight,
              })
            }
          }}
          className="block h-auto w-full max-w-full rounded-2xl border border-border object-contain"
        />

        {isEditable && selected && (
          <>
            {HANDLE_DIRECTIONS.map((direction) => (
              <button
                key={direction}
                type="button"
                aria-label={`Resize image from ${direction}`}
                onPointerDown={(e) => handleResizeStart(e, direction)}
                className={cn(
                  "absolute z-10 border-2 border-primary bg-background shadow-sm transition-transform hover:scale-125 focus-visible:outline-none",
                  HANDLE_STYLES[direction]
                )}
              />
            ))}
          </>
        )}

        {resizingWidth !== null && previewHeight !== null && (
          <div
            contentEditable={false}
            className="pointer-events-none absolute bottom-2.5 end-2.5 z-20 rounded-lg bg-foreground/85 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-background shadow-sm"
          >
            {resizingWidth} × {previewHeight}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  )
}
