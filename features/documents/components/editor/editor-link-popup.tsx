"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import type { Editor } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRight01Icon,
  Copy01Icon,
  Globe02Icon,
  PencilEdit01Icon,
  Unlink01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface ActiveLinkPopupState {
  href: string
  text: string
  from: number
  to: number
  top: number
  left: number
}

interface EditorLinkPopupProps {
  editor: Editor | null
  activeLink: ActiveLinkPopupState
  onClose: () => void
  onUpdateActiveLink: (next: ActiveLinkPopupState) => void
}

export function toSafeExternalUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  return /^(https?:\/\/|mailto:)/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
}

function formatLinkHost(href: string): { host: string; displayPath: string } {
  try {
    const parsed = new URL(toSafeExternalUrl(href))
    const host = parsed.hostname.replace(/^www\./i, "")
    const cleanPath =
      parsed.pathname === "/" && !parsed.search
        ? ""
        : `${parsed.pathname}${parsed.search}`
    return {
      host,
      displayPath: `${host}${cleanPath}`,
    }
  } catch {
    return {
      host: href,
      displayPath: href,
    }
  }
}

export function EditorLinkPopup({
  editor,
  activeLink,
  onClose,
  onUpdateActiveLink,
}: EditorLinkPopupProps) {
  const popupRef = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState(false)
  const [draftText, setDraftText] = useState(activeLink.text)
  const [draftUrl, setDraftUrl] = useState(activeLink.href)

  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null
      if (!target) return
      if (popupRef.current?.contains(target)) return
      if (target.closest("a")) return
      onClose()
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("mousedown", handlePointerDown)
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [onClose])

  const safeHref = toSafeExternalUrl(activeLink.href)
  const { host, displayPath } = formatLinkHost(activeLink.href)
  const displayTitle = activeLink.text.trim() || host

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(safeHref)
      toast.success("Link copied")
    } catch {
      toast.error("Could not copy link")
    }
  }

  function handleUnlink() {
    if (!editor) return
    editor
      .chain()
      .focus()
      .setTextSelection({ from: activeLink.from, to: activeLink.to })
      .unsetLink()
      .run()
    onClose()
  }

  function handleSaveEdit(e: FormEvent) {
    e.preventDefault()
    if (!editor) return

    const trimmedUrl = draftUrl.trim()
    if (!trimmedUrl) {
      handleUnlink()
      return
    }

    const nextHref = toSafeExternalUrl(trimmedUrl)
    const nextText = draftText.trim() || nextHref

    if (nextText === activeLink.text) {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: activeLink.from, to: activeLink.to })
        .setLink({ href: nextHref })
        .run()
    } else {
      const samplePos = Math.min(
        activeLink.from + 1,
        editor.state.doc.content.size
      )
      const preservedMarks = editor.state.doc
        .resolve(samplePos)
        .marks()
        .filter((m) => m.type.name !== "link")
        .map((m) => ({ type: m.type.name, attrs: m.attrs }))

      editor
        .chain()
        .focus()
        .insertContentAt(
          { from: activeLink.from, to: activeLink.to },
          {
            type: "text",
            text: nextText,
            marks: [
              ...preservedMarks,
              { type: "link", attrs: { href: nextHref } },
            ],
          }
        )
        .run()
    }

    onUpdateActiveLink({
      ...activeLink,
      href: nextHref,
      text: nextText,
      to: activeLink.from + nextText.length,
    })
    setEditing(false)
    toast.success("Link updated")
  }

  return (
    <div
      ref={popupRef}
      style={{ top: activeLink.top, left: activeLink.left }}
      className="animate-pop-in absolute z-30 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border bg-popover p-3 text-popover-foreground shadow-lg"
    >
      {editing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="inline-link-text" className="text-xs">
              Text
            </Label>
            <Input
              id="inline-link-text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Link text"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="inline-link-url" className="text-xs">
              URL
            </Label>
            <Input
              id="inline-link-url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://example.com"
              autoFocus
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="xs">
              Apply
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border bg-muted/60 text-muted-foreground">
                <HugeiconsIcon
                  icon={Globe02Icon}
                  strokeWidth={2}
                  className="size-3.5"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-sm font-medium text-primary hover:underline"
                >
                  {displayTitle}
                </a>
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-xs text-muted-foreground hover:text-foreground"
                >
                  {displayPath}
                </a>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => void handleCopy()}
                title="Copy link"
                aria-label="Copy link"
              >
                <HugeiconsIcon icon={Copy01Icon} strokeWidth={2} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setEditing(true)}
                title="Edit link"
                aria-label="Edit link"
              >
                <HugeiconsIcon icon={PencilEdit01Icon} strokeWidth={2} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={handleUnlink}
                title="Remove link"
                aria-label="Remove link"
              >
                <HugeiconsIcon icon={Unlink01Icon} strokeWidth={2} />
              </Button>
            </div>
          </div>

          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl border bg-muted/35 px-3 py-2 text-xs transition-colors hover:bg-muted/70"
          >
            <span className="min-w-0 truncate text-muted-foreground">
              <span className="font-medium text-foreground">{host}</span>
              {" · Open in new window"}
            </span>
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              strokeWidth={2}
              className="size-3.5 shrink-0 text-muted-foreground"
            />
          </a>
        </div>
      )}
    </div>
  )
}
