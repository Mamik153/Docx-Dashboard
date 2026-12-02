"use client"

import { useState, type FormEvent } from "react"
import type { Editor } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link01Icon, Unlink01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Toggle } from "@/components/ui/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface EditorLinkPopoverProps {
  editor: Editor | null
}

export function EditorLinkPopover({ editor }: EditorLinkPopoverProps) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState("")
  const [text, setText] = useState("")

  const isLinkActive = editor?.isActive("link") ?? false

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && editor) {
      const currentHref = String(editor.getAttributes("link").href ?? "")
      const { from, to } = editor.state.selection
      const selectedText = editor.state.doc.textBetween(from, to, " ")
      setUrl(currentHref)
      setText(selectedText)
    }
    setOpen(nextOpen)
  }

  function handleApplyLink(e: FormEvent) {
    e.preventDefault()
    if (!editor) return
    const trimmed = url.trim()
    if (!trimmed) {
      editor.chain().focus().unsetLink().run()
      setOpen(false)
      return
    }
    const safeUrl = /^(https?:\/\/|mailto:)/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`

    const { from, to } = editor.state.selection
    if (from === to && text.trim()) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: text.trim(),
          marks: [{ type: "link", attrs: { href: safeUrl } }],
        })
        .run()
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: safeUrl })
        .run()
    }
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Toggle
                  size="sm"
                  pressed={isLinkActive}
                  aria-label="Insert or edit link"
                  className="transition-transform duration-100 active:scale-95"
                />
              }
            >
              <HugeiconsIcon icon={Link01Icon} strokeWidth={2} />
            </PopoverTrigger>
          }
        />
        <TooltipContent>Insert link</TooltipContent>
      </Tooltip>
      <PopoverContent className="w-80">
        <PopoverHeader>
          <PopoverTitle className="font-heading text-sm">
            {isLinkActive ? "Edit hyperlink" : "Insert hyperlink"}
          </PopoverTitle>
        </PopoverHeader>
        <form onSubmit={handleApplyLink} className="space-y-3">
          {!isLinkActive && (
            <div className="space-y-1">
              <Label htmlFor="link-text" className="text-xs">
                Display text (optional)
              </Label>
              <Input
                id="link-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Read the spec"
              />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="link-url" className="text-xs">
              URL
            </Label>
            <Input
              id="link-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://ajaia.dev/docs"
              autoFocus
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            {isLinkActive ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  editor?.chain().focus().unsetLink().run()
                  setOpen(false)
                }}
              >
                <HugeiconsIcon icon={Unlink01Icon} strokeWidth={2} />
                <span>Remove</span>
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" size="sm">
              Apply
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
