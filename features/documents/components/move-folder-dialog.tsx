"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CheckIcon, FolderMoveToIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiFetch } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { DocumentDetail, FolderSummary } from "@/types"

interface MoveFolderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string
  documentTitle: string
  currentFolderId: string | null
  folders: FolderSummary[]
  onMoved: (doc: DocumentDetail) => void
}

export function MoveFolderDialog({
  open,
  onOpenChange,
  documentId,
  documentTitle,
  currentFolderId,
  folders,
  onMoved,
}: MoveFolderDialogProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(
    currentFolderId
  )
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (saving) return
    setSaving(true)
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        `/api/v1/documents/${documentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folderId: selectedFolderId }),
        }
      )
      toast.success(
        res.document.folder
          ? `Moved to "${res.document.folder.name}"`
          : "Removed from folder"
      )
      onMoved(res.document)
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not move document")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <HugeiconsIcon
              icon={FolderMoveToIcon}
              strokeWidth={2}
              className="size-5 text-primary"
            />
            <span>Move &ldquo;{documentTitle}&rdquo;</span>
          </DialogTitle>
          <DialogDescription>
            Choose a folder to keep your workspace organized.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-64 overflow-y-auto pe-1">
          <button
            type="button"
            onClick={() => setSelectedFolderId(null)}
            className={cn(
              "flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-sm transition-all duration-150",
              selectedFolderId === null
                ? "border-primary bg-primary/5 font-medium"
                : "hover:bg-muted/50"
            )}
          >
            <span className="text-muted-foreground">Unfiled (No folder)</span>
            {selectedFolderId === null && (
              <HugeiconsIcon
                icon={CheckIcon}
                strokeWidth={2}
                className="size-4 text-primary"
              />
            )}
          </button>

          {folders.map((folder) => {
            const active = selectedFolderId === folder.id
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setSelectedFolderId(folder.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-sm transition-all duration-150",
                  active
                    ? "border-primary bg-primary/5 font-medium"
                    : "hover:bg-muted/50"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: folder.color }}
                  />
                  <span>{folder.name}</span>
                </span>
                {active && (
                  <HugeiconsIcon
                    icon={CheckIcon}
                    strokeWidth={2}
                    className="size-4 text-primary"
                  />
                )}
              </button>
            )
          })}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? "Moving..." : "Move document"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
