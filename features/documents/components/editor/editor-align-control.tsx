"use client"

import { useState } from "react"
import type { Editor } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ChevronDownIcon,
  TextAlignCenterIcon,
  TextAlignJustifyCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TextIndentLessIcon,
  TextIndentMoreIcon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  getActiveContentAlign,
  type ContentAlign,
} from "./align-indent-extension"

const ALIGN_OPTIONS: Array<{
  value: ContentAlign
  label: string
  icon: typeof TextAlignLeftIcon
}> = [
  { value: "left", label: "Left align", icon: TextAlignLeftIcon },
  { value: "center", label: "Center align", icon: TextAlignCenterIcon },
  { value: "right", label: "Right align", icon: TextAlignRightIcon },
  { value: "justify", label: "Justify", icon: TextAlignJustifyCenterIcon },
]

interface EditorAlignControlProps {
  editor: Editor | null
}

export function EditorAlignControl({ editor }: EditorAlignControlProps) {
  const [open, setOpen] = useState(false)

  const activeAlign = getActiveContentAlign(editor)
  const ActiveIcon =
    ALIGN_OPTIONS.find((opt) => opt.value === activeAlign)?.icon ??
    TextAlignLeftIcon
  const isImageSelected = editor?.isActive("image") ?? false

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Align & Indent"
                  className="h-7 gap-1 px-2 transition-transform duration-100 active:scale-95"
                />
              }
            >
              <HugeiconsIcon icon={ActiveIcon} strokeWidth={2} />
              <HugeiconsIcon
                icon={ChevronDownIcon}
                strokeWidth={2}
                className="size-3 text-muted-foreground"
              />
            </PopoverTrigger>
          }
        />
        <TooltipContent>Align &amp; Indent</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-auto p-2.5">
        <PopoverHeader className="pb-2">
          <PopoverTitle className="font-heading text-xs font-semibold text-muted-foreground">
            Align &amp; Indent
          </PopoverTitle>
        </PopoverHeader>

        <div className="space-y-2">
          <div className="flex items-center gap-1">
            {ALIGN_OPTIONS.map((option) => (
              <Tooltip key={option.value}>
                <TooltipTrigger
                  render={
                    <Toggle
                      size="sm"
                      pressed={activeAlign === option.value}
                      aria-label={option.label}
                      onPressedChange={() => {
                        editor
                          ?.chain()
                          .focus()
                          .setContentAlign(option.value)
                          .run()
                        setOpen(false)
                      }}
                    />
                  }
                >
                  <HugeiconsIcon icon={option.icon} strokeWidth={2} />
                </TooltipTrigger>
                <TooltipContent>{option.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>

          {!isImageSelected && (
            <>
              <Separator />
              <div className="flex items-center justify-between gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="flex-1 justify-start gap-1.5"
                  onClick={() => editor?.chain().focus().decreaseIndent().run()}
                >
                  <HugeiconsIcon icon={TextIndentLessIcon} strokeWidth={2} />
                  <span>Outdent</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="flex-1 justify-start gap-1.5"
                  onClick={() => editor?.chain().focus().increaseIndent().run()}
                >
                  <HugeiconsIcon icon={TextIndentMoreIcon} strokeWidth={2} />
                  <span>Indent</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
