"use client"

import type { Editor } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Eraser01Icon,
  FileImportIcon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Redo02Icon,
  TextBoldIcon,
  TextItalicIcon,
  TextUnderlineIcon,
  Undo02Icon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { EditorAlignControl } from "./editor-align-control"
import { EditorImagePopover } from "./editor-image-popover"
import { EditorLinkPopover } from "./editor-link-popover"
import { EditorTablePopover } from "./editor-table-popover"
import { FONT_SIZE_PRESETS } from "./font-size-extension"

type BlockStyle = "paragraph" | "h1" | "h2" | "h3"

const BLOCK_STYLE_LABELS: Record<BlockStyle, string> = {
  paragraph: "Normal text",
  h1: "Heading 1",
  h2: "Heading 2",
  h3: "Heading 3",
}

function ToolbarToggle({
  label,
  tooltip,
  pressed,
  icon,
  onPressedChange,
}: {
  label: string
  tooltip: string
  pressed: boolean
  icon: typeof TextBoldIcon
  onPressedChange: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toggle
            size="sm"
            pressed={pressed}
            onPressedChange={onPressedChange}
            aria-label={label}
            className="transition-transform duration-100 active:scale-95"
          />
        }
      >
        <HugeiconsIcon icon={icon} strokeWidth={2} />
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

function ToolbarAction({
  label,
  tooltip,
  disabled,
  icon,
  onClick,
}: {
  label: string
  tooltip: string
  disabled?: boolean
  icon: typeof Undo02Icon
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            onClick={onClick}
            aria-label={label}
            className="transition-transform duration-100 active:scale-95"
          />
        }
      >
        <HugeiconsIcon icon={icon} strokeWidth={2} />
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

interface EditorToolbarProps {
  editor: Editor | null
  editable: boolean
  onOpenImportFragment: () => void
}

export function EditorToolbar({
  editor,
  editable,
  onOpenImportFragment,
}: EditorToolbarProps) {
  const activeBlockStyle: BlockStyle = editor?.isActive("heading", { level: 1 })
    ? "h1"
    : editor?.isActive("heading", { level: 2 })
      ? "h2"
      : editor?.isActive("heading", { level: 3 })
        ? "h3"
        : "paragraph"

  function handleBlockChange(value: string) {
    if (!editor || !editable) return
    const chain = editor.chain().focus()
    if (value === "paragraph") {
      chain.setParagraph().run()
    } else if (value === "h1") {
      chain.toggleHeading({ level: 1 }).run()
    } else if (value === "h2") {
      chain.toggleHeading({ level: 2 }).run()
    } else if (value === "h3") {
      chain.toggleHeading({ level: 3 }).run()
    }
  }

  const activeFontSize = editor?.getAttributes("fontSize").size as
    | number
    | undefined
  const activeFontSizeValue = activeFontSize ? String(activeFontSize) : "default"

  function handleFontSizeChange(value: string) {
    if (!editor || !editable) return
    if (value === "default") {
      editor.chain().focus().unsetFontSize().run()
      return
    }
    const parsed = Number.parseInt(value, 10)
    if (Number.isFinite(parsed)) {
      editor.chain().focus().setFontSize(parsed).run()
    }
  }

  return (
    <div className="sticky top-18 z-20 flex flex-wrap items-center gap-1 rounded-2xl border bg-background/95 p-1.5 shadow-xs backdrop-blur-sm">
      <Select
        value={activeBlockStyle}
        onValueChange={(v) => v && handleBlockChange(v)}
      >
        <SelectTrigger size="sm" className="w-32 border-0 bg-muted/50">
          <SelectValue>{BLOCK_STYLE_LABELS[activeBlockStyle]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="paragraph">Normal text</SelectItem>
          <SelectItem value="h1">Heading 1</SelectItem>
          <SelectItem value="h2">Heading 2</SelectItem>
          <SelectItem value="h3">Heading 3</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={activeFontSizeValue}
        onValueChange={(v) => v && handleFontSizeChange(v)}
      >
        <SelectTrigger
          size="sm"
          aria-label="Text size"
          className="w-20 border-0 bg-muted/50 tabular-nums"
        >
          <SelectValue>
            {activeFontSize ? `${activeFontSize}px` : "Size"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default">Default</SelectItem>
          {activeFontSize &&
            !FONT_SIZE_PRESETS.includes(
              activeFontSize as (typeof FONT_SIZE_PRESETS)[number]
            ) && (
              <SelectItem value={String(activeFontSize)}>
                {activeFontSize}px
              </SelectItem>
            )}
          {FONT_SIZE_PRESETS.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {size}px
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarToggle
        label="Bold"
        tooltip="Bold (⌘B)"
        pressed={editor?.isActive("bold") ?? false}
        icon={TextBoldIcon}
        onPressedChange={() => editor?.chain().focus().toggleBold().run()}
      />
      <ToolbarToggle
        label="Italic"
        tooltip="Italic (⌘I)"
        pressed={editor?.isActive("italic") ?? false}
        icon={TextItalicIcon}
        onPressedChange={() => editor?.chain().focus().toggleItalic().run()}
      />
      <ToolbarToggle
        label="Underline"
        tooltip="Underline (⌘U)"
        pressed={editor?.isActive("underline") ?? false}
        icon={TextUnderlineIcon}
        onPressedChange={() => editor?.chain().focus().toggleUnderline().run()}
      />

      <Separator orientation="vertical" className="mx-1 h-5" />

      <EditorAlignControl editor={editor} />

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarToggle
        label="Bulleted list"
        tooltip="Bulleted list"
        pressed={editor?.isActive("bulletList") ?? false}
        icon={LeftToRightListBulletIcon}
        onPressedChange={() => editor?.chain().focus().toggleBulletList().run()}
      />
      <ToolbarToggle
        label="Numbered list"
        tooltip="Numbered list"
        pressed={editor?.isActive("orderedList") ?? false}
        icon={LeftToRightListNumberIcon}
        onPressedChange={() =>
          editor?.chain().focus().toggleOrderedList().run()
        }
      />

      <Separator orientation="vertical" className="mx-1 h-5" />

      <EditorLinkPopover editor={editor} />
      <EditorImagePopover editor={editor} />
      <EditorTablePopover editor={editor} />

      <ToolbarAction
        label="Clear formatting"
        tooltip="Clear formatting"
        icon={Eraser01Icon}
        onClick={() =>
          editor?.chain().focus().unsetAllMarks().clearNodes().run()
        }
      />

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarAction
        label="Undo"
        tooltip="Undo (⌘Z)"
        disabled={!editor?.can().undo()}
        icon={Undo02Icon}
        onClick={() => editor?.chain().focus().undo().run()}
      />
      <ToolbarAction
        label="Redo"
        tooltip="Redo (⇧⌘Z)"
        disabled={!editor?.can().redo()}
        icon={Redo02Icon}
        onClick={() => editor?.chain().focus().redo().run()}
      />

      <div className="ms-auto flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenImportFragment}
          className="text-xs transition-transform duration-100 active:scale-95"
        >
          <HugeiconsIcon icon={FileImportIcon} strokeWidth={2} />
          <span className="hidden sm:inline">Insert file</span>
        </Button>
      </div>
    </div>
  )
}
