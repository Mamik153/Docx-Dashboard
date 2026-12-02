"use client"

import { useState, type FormEvent } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { FolderAddIcon } from "@hugeicons/core-free-icons"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiFetch } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import type { FolderSummary } from "@/types"

const FOLDER_COLORS = [
  { label: "Indigo", value: "#4f46e5" },
  { label: "Sky", value: "#0ea5e9" },
  { label: "Emerald", value: "#10b981" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Rose", value: "#f43f5e" },
  { label: "Violet", value: "#8b5cf6" },
]

interface CreateFolderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (folder: FolderSummary) => void
}

export function CreateFolderDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateFolderDialogProps) {
  const [name, setName] = useState("")
  const [color, setColor] = useState(FOLDER_COLORS[0].value)
  const [saving, setSaving] = useState(false)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setName("")
      setColor(FOLDER_COLORS[0].value)
    }
    onOpenChange(nextOpen)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || saving) return
    setSaving(true)
    try {
      const res = await apiFetch<{ folder: FolderSummary }>("/api/v1/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), color }),
      })
      toast.success(`Created folder "${res.folder.name}"`)
      onCreated(res.folder)
      handleOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create folder")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <HugeiconsIcon
              icon={FolderAddIcon}
              strokeWidth={2}
              className="size-5 text-primary"
            />
            <span>Create Folder</span>
          </DialogTitle>
          <DialogDescription>
            Organize specs, RFCs, and drafts into shared workspace folders.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="folder-name">Folder name</Label>
            <Input
              id="folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Q1 Launch"
              maxLength={40}
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label>Color tag</Label>
            <div className="flex flex-wrap items-center gap-2">
              {FOLDER_COLORS.map((item) => {
                const active = color === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setColor(item.value)}
                    aria-label={item.label}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-all duration-150 active:scale-95",
                      active
                        ? "border-primary bg-primary/10 font-medium text-foreground ring-2 ring-primary/20"
                        : "hover:bg-muted"
                    )}
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: item.value }}
                    />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving ? "Creating..." : "Create folder"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
