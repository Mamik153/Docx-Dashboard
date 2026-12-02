"use client"

import { useRef, useState, type FormEvent } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  FileImportIcon,
  Upload02Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"
import type { DocumentDetail, FolderSummary } from "@/types"

interface ImportFileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode?: "document" | "fragment"
  folders?: FolderSummary[]
  defaultFolderId?: string | null
  onCreatedDocument?: (doc: DocumentDetail) => void
  onImportedFragment?: (fragment: {
    fileName: string
    contentHtml: string
  }) => void
}

export function ImportFileDialog({
  open,
  onOpenChange,
  mode = "document",
  folders = [],
  defaultFolderId,
  onCreatedDocument,
  onImportedFragment,
}: ImportFileDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [title, setTitle] = useState("")
  const [folderId, setFolderId] = useState<string>(
    defaultFolderId ?? folders[0]?.id ?? "unfiled"
  )
  const [dragActive, setDragActive] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setSelectedFile(null)
      setTitle("")
      setErrorMessage(null)
      setDragActive(false)
    }
    onOpenChange(nextOpen)
  }

  function validateAndSelectFile(file: File | undefined) {
    if (!file) return
    const lowerName = file.name.toLowerCase()
    const validExt = siteConfig.upload.supportedExtensions.some((ext) =>
      lowerName.endsWith(ext)
    )
    if (!validExt) {
      setErrorMessage(
        `Unsupported file format. Please upload ${siteConfig.upload.supportedExtensions.join(", ")} (max ${siteConfig.upload.maxLabel}).`
      )
      setSelectedFile(null)
      return
    }
    if (file.size === 0) {
      setErrorMessage("This file appears to be empty.")
      setSelectedFile(null)
      return
    }
    if (file.size > siteConfig.upload.maxBytes) {
      setErrorMessage(
        `File exceeds ${siteConfig.upload.maxLabel} maximum upload limit.`
      )
      setSelectedFile(null)
      return
    }

    setErrorMessage(null)
    setSelectedFile(file)
    if (!title && mode === "document") {
      setTitle(file.name.replace(/\.(txt|md|docx)$/i, ""))
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!selectedFile) {
      setErrorMessage("Please choose a .txt, .md, or .docx file first.")
      return
    }

    setUploading(true)
    setErrorMessage(null)

    try {
      const formData = new FormData()
      formData.append("file", selectedFile)
      formData.append("mode", mode)
      if (mode === "document") {
        formData.append("title", title.trim())
        if (folderId && folderId !== "unfiled") {
          formData.append("folderId", folderId)
        }
      }

      const res = await fetch("/api/v1/documents/import", {
        method: "POST",
        body: formData,
        credentials: "same-origin",
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Import failed")
      }

      if (mode === "fragment" && json.data?.fragment) {
        toast.success(`Imported content from ${selectedFile.name}`)
        onImportedFragment?.(json.data.fragment)
        handleDialogOpenChange(false)
      } else if (json.data?.document) {
        toast.success(
          `Created "${json.data.document.title}" from ${selectedFile.name}`
        )
        onCreatedDocument?.(json.data.document)
        handleDialogOpenChange(false)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not import file"
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <HugeiconsIcon
              icon={FileImportIcon}
              strokeWidth={2}
              className="size-5 text-primary"
            />
            <span>
              {mode === "fragment"
                ? "Import File into Current Draft"
                : "Import File as New Document"}
            </span>
          </DialogTitle>
          <DialogDescription>
            {mode === "fragment"
              ? "Appends sanitized headings, lists, tables, and paragraphs from your file into this document."
              : "Converts your file into an editable rich-text document saved in your workspace."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragActive(false)
              validateAndSelectFile(e.dataTransfer.files?.[0])
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            className={cn(
              "flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-150 cursor-pointer",
              dragActive
                ? "border-primary bg-primary/5 scale-[1.01]"
                : "border-border hover:border-primary/50 hover:bg-muted/40"
            )}
          >
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <HugeiconsIcon
                icon={Upload02Icon}
                strokeWidth={2}
                className="size-5"
              />
            </div>
            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-sm font-medium">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(selectedFile.size / 1024).toFixed(1)} KB · Click to replace
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Drop a file here, or click to browse
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {siteConfig.upload.supportedExtensions.map((ext) => (
                    <Badge key={ext} variant="secondary">
                      {ext}
                    </Badge>
                  ))}
                  <span className="text-xs text-muted-foreground">
                    · Max {siteConfig.upload.maxLabel}
                  </span>
                </div>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={siteConfig.upload.acceptAttribute}
              className="hidden"
              onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
            />
          </div>

          {mode === "document" && (
            <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
              <div className="space-y-1.5">
                <Label htmlFor="import-title">Document title</Label>
                <Input
                  id="import-title"
                  placeholder="Imported Document"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="import-folder">Folder</Label>
                <Select
                  value={folderId}
                  onValueChange={(v) => v && setFolderId(v)}
                >
                  <SelectTrigger id="import-folder" className="w-full">
                    <SelectValue>
                      {folderId === "unfiled"
                        ? "Unfiled"
                        : (folders.find((f) => f.id === folderId)?.name ??
                          "Unfiled")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unfiled">Unfiled</SelectItem>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {errorMessage && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errorMessage}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleDialogOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedFile || uploading}>
              {uploading
                ? "Importing..."
                : mode === "fragment"
                  ? "Insert into Draft"
                  : "Import & Open"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
