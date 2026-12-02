"use client"

import { useEffect, useReducer, type RefObject } from "react"
import CharacterCount from "@tiptap/extension-character-count"
import Image from "@tiptap/extension-image"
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
import { uploadEditorImageFile } from "./editor/editor-image-upload"
import { EditorToolbar } from "./editor/editor-toolbar"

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
      Image.configure({
        allowBase64: true,
      }),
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
      handleDrop: (_view, event, _slice, moved) => {
        if (!editable || moved) return false
        const file = event.dataTransfer?.files?.[0]
        if (!file || !file.type.startsWith("image/")) return false
        event.preventDefault()
        void uploadEditorImageFile(file)
          .then((url) => {
            editor
              ?.chain()
              .focus()
              .setImage({ src: url, alt: file.name })
              .run()
            toast.success("Image added")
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
        for (const item of Array.from(items)) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile()
            if (!file) continue
            event.preventDefault()
            void uploadEditorImageFile(file)
              .then((url) => {
                editor
                  ?.chain()
                  .focus()
                  .setImage({ src: url, alt: "Pasted image" })
                  .run()
                toast.success("Image pasted")
              })
              .catch((err) =>
                toast.error(
                  err instanceof Error ? err.message : "Image paste failed"
                )
              )
            return true
          }
        }
        return false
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

      <div className="ajaia-editor">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
