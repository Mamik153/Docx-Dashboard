"use client"

import { useEffect, useReducer, useRef, useState, type RefObject } from "react"
import { getMarkRange } from "@tiptap/core"
import CharacterCount from "@tiptap/extension-character-count"
import Placeholder from "@tiptap/extension-placeholder"
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { HugeiconsIcon } from "@hugeicons/react"
import { LockIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { AlignIndent } from "./editor/align-indent-extension"
import { uploadEditorImageFile } from "./editor/editor-image-upload"
import {
  EditorLinkPopup,
  toSafeExternalUrl,
  type ActiveLinkPopupState,
} from "./editor/editor-link-popup"
import { EditorToolbar } from "./editor/editor-toolbar"
import { FontSize } from "./editor/font-size-extension"
import { ImageGroup } from "./editor/image-group-extension"
import { insertImagesSmartly } from "./editor/insert-images"
import { ResizableImage } from "./editor/resizable-image-extension"

interface TipTapEditorProps {
  initialJson: Record<string, unknown>
  initialHtml: string
  editable: boolean
  onContentChange: (payload: {
    contentJson: Record<string, unknown>
    contentHtml: string
    wordCount: number
  }) => void
  onRequestSave: () => void
  onOpenImportFragment: () => void
  insertHtmlRef?: RefObject<((html: string) => void) | null>
}

export function TipTapEditor({
  initialJson,
  initialHtml,
  editable,
  onContentChange,
  onRequestSave,
  onOpenImportFragment,
  insertHtmlRef,
}: TipTapEditorProps) {
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0)
  const editorSurfaceRef = useRef<HTMLDivElement>(null)
  const [activeLink, setActiveLink] = useState<ActiveLinkPopupState | null>(
    null
  )

  const hasJsonNodes =
    Array.isArray(initialJson?.content) && initialJson.content.length > 0
  const initialContent = hasJsonNodes ? initialJson : initialHtml

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            target: "_blank",
            rel: "noopener noreferrer nofollow",
          },
        },
      }),
      ResizableImage.configure({
        allowBase64: true,
      }),
      ImageGroup,
      AlignIndent,
      FontSize,
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder:
          "Start writing, drop an image, insert a table, or import a .txt / .md / .docx file...",
      }),
      CharacterCount,
    ],
    content: initialContent,
    editorProps: {
      handleDOMEvents: {
        click: (view, event) => {
          const target = event.target as HTMLElement | null
          const anchor = target?.closest("a")
          if (!anchor) {
            setActiveLink(null)
            return false
          }

          const rawHref = anchor.getAttribute("href") ?? ""
          if (!rawHref) return false
          const safeHref = toSafeExternalUrl(rawHref)

          if (!view.editable || event.metaKey || event.ctrlKey) {
            event.preventDefault()
            window.open(safeHref, "_blank", "noopener,noreferrer")
            return true
          }

          event.preventDefault()
          const surfaceEl = editorSurfaceRef.current
          if (!surfaceEl) return false

          const linkType = view.state.schema.marks.link
          const coords = view.posAtCoords({
            left: event.clientX,
            top: event.clientY,
          })
          const basePos = coords?.pos ?? view.posAtDOM(anchor, 0)
          const maxDocPos = view.state.doc.content.size
          const resolvedPos = view.state.doc.resolve(
            Math.min(Math.max(basePos, 0), maxDocPos)
          )
          const nextResolvedPos = view.state.doc.resolve(
            Math.min(Math.max(basePos + 1, 0), maxDocPos)
          )
          const range = linkType
            ? (getMarkRange(resolvedPos, linkType) ??
              getMarkRange(nextResolvedPos, linkType))
            : null

          const from = range?.from ?? basePos
          const to = range?.to ?? basePos + (anchor.textContent?.length ?? 0)
          const text =
            range !== null && range !== undefined
              ? view.state.doc.textBetween(from, to, " ")
              : anchor.textContent ?? ""

          const anchorRect = anchor.getBoundingClientRect()
          const surfaceRect = surfaceEl.getBoundingClientRect()
          const maxLeft = Math.max(0, surfaceRect.width - 328)
          const left = Math.max(
            0,
            Math.min(anchorRect.left - surfaceRect.left, maxLeft)
          )
          const top = anchorRect.bottom - surfaceRect.top + 8

          setActiveLink({
            href: rawHref,
            text,
            from,
            to,
            top,
            left,
          })
          return false
        },
      },
      handleDrop: (_view, event, _slice, moved) => {
        if (!editable || moved) return false
        const imageFiles = Array.from(event.dataTransfer?.files ?? []).filter(
          (file) => file.type.startsWith("image/")
        )
        if (imageFiles.length === 0) return false
        event.preventDefault()
        void Promise.all(
          imageFiles.map(async (file) => ({
            src: await uploadEditorImageFile(file),
            alt: file.name,
          }))
        )
          .then((uploaded) => {
            if (!editor) return
            insertImagesSmartly(editor, uploaded)
            toast.success(
              uploaded.length > 1
                ? `${uploaded.length} images added`
                : "Image added"
            )
          })
          .catch((err) =>
            toast.error(
              err instanceof Error ? err.message : "Image upload failed"
            )
          )
        return true
      },
      handlePaste: (_view, event) => {
        if (!editable) return false
        const items = event.clipboardData?.items
        if (!items) return false
        const imageFiles = Array.from(items)
          .filter((item) => item.type.startsWith("image/"))
          .map((item) => item.getAsFile())
          .filter((file): file is File => Boolean(file))
        if (imageFiles.length === 0) return false
        event.preventDefault()
        void Promise.all(
          imageFiles.map(async (file) => ({
            src: await uploadEditorImageFile(file),
            alt: "Pasted image",
          }))
        )
          .then((uploaded) => {
            if (!editor) return
            insertImagesSmartly(editor, uploaded)
            toast.success(
              uploaded.length > 1
                ? `${uploaded.length} images pasted`
                : "Image pasted"
            )
          })
          .catch((err) =>
            toast.error(
              err instanceof Error ? err.message : "Image paste failed"
            )
          )
        return true
      },
    },
    onSelectionUpdate: () => forceUpdate(),
    onTransaction: () => forceUpdate(),
    onUpdate: ({ editor: activeEditor }) => {
      const words = activeEditor.storage.characterCount?.words?.() ?? 0
      onContentChange({
        contentJson: activeEditor.getJSON() as Record<string, unknown>,
        contentHtml: activeEditor.getHTML(),
        wordCount: words,
      })
    },
  })

  useEffect(() => {
    if (editor && editor.isEditable !== editable) {
      editor.setEditable(editable)
    }
  }, [editor, editable])

  useEffect(() => {
    if (!insertHtmlRef) return
    insertHtmlRef.current = (html: string) => {
      if (!editor || !editable) return
      editor.chain().focus("end").insertContent(html).run()
    }
    return () => {
      insertHtmlRef.current = null
    }
  }, [editor, editable, insertHtmlRef])

  useEffect(() => {
    function handleSaveShortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (editable) {
          onRequestSave()
        }
      }
    }
    window.addEventListener("keydown", handleSaveShortcut)
    return () => window.removeEventListener("keydown", handleSaveShortcut)
  }, [editable, onRequestSave])

  return (
    <div className="space-y-4">
      {editable ? (
        <EditorToolbar
          editor={editor}
          editable={editable}
          onOpenImportFragment={onOpenImportFragment}
        />
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={LockIcon}
              strokeWidth={2}
              className="size-4 shrink-0"
            />
            <span>
              You have <strong>Viewer</strong> access. Ask{" "}
              <strong>the document owner</strong> for Editor access to make
              changes.
            </span>
          </div>
          <Badge variant="outline" className="bg-background/70">
            Read-only
          </Badge>
        </div>
      )}

      <div ref={editorSurfaceRef} className="ajaia-editor relative">
        <EditorContent editor={editor} />
        {editable && activeLink && (
          <EditorLinkPopup
            key={`${activeLink.from}:${activeLink.to}:${activeLink.href}`}
            editor={editor}
            activeLink={activeLink}
            onClose={() => setActiveLink(null)}
            onUpdateActiveLink={setActiveLink}
          />
        )}
      </div>
    </div>
  )
}
