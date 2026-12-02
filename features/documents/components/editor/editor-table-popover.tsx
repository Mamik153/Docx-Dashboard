"use client"

import { useState } from "react"
import type { Editor } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { TableIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface EditorTablePopoverProps {
  editor: Editor | null
}

export function EditorTablePopover({ editor }: EditorTablePopoverProps) {
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState({ cols: 1, rows: 1 })

  const inTable = editor?.isActive("table") ?? false

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setHover({ cols: 1, rows: 1 })
        setOpen(nextOpen)
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Toggle
                  size="sm"
                  pressed={inTable}
                  aria-label="Insert table"
                  className="transition-transform duration-100 active:scale-95"
                />
              }
            >
              <HugeiconsIcon icon={TableIcon} strokeWidth={2} />
            </PopoverTrigger>
          }
        />
        <TooltipContent>Insert table</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-auto p-3">
        <div className="space-y-2.5">
          <div
            role="grid"
            aria-label="Select table dimensions"
            className="grid gap-1"
            style={{ gridTemplateColumns: "repeat(11, minmax(0, 1fr))" }}
          >
            {Array.from({ length: 5 }, (_, rIdx) => {
              const row = rIdx + 1
              return Array.from({ length: 11 }, (_, cIdx) => {
                const col = cIdx + 1
                const active = row <= hover.rows && col <= hover.cols
                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    aria-label={`Insert ${col} by ${row} table`}
                    onMouseEnter={() => setHover({ cols: col, rows: row })}
                    onFocus={() => setHover({ cols: col, rows: row })}
                    onClick={() => {
                      editor
                        ?.chain()
                        .focus()
                        .insertTable({
                          rows: row,
                          cols: col,
                          withHeaderRow: true,
                        })
                        .run()
                      setOpen(false)
                    }}
                    className={`size-4 rounded-[2px] border transition-colors duration-75 ${
                      active
                        ? "border-primary bg-primary/20"
                        : "border-border bg-background hover:border-primary/50"
                    }`}
                  />
                )
              })
            })}
          </div>
          <div className="text-center text-xs font-medium text-foreground tabular-nums">
            {hover.cols} x {hover.rows}
          </div>

          {inTable && (
            <>
              <Separator />
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => editor?.chain().focus().addRowAfter().run()}
                >
                  + Row
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => editor?.chain().focus().addColumnAfter().run()}
                >
                  + Col
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => editor?.chain().focus().deleteRow().run()}
                >
                  - Row
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => editor?.chain().focus().deleteColumn().run()}
                >
                  - Col
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="xs"
                  onClick={() => {
                    editor?.chain().focus().deleteTable().run()
                    setOpen(false)
                  }}
                >
                  Delete
                </Button>
              </div>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
