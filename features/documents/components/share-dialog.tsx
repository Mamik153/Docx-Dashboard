"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Copy01Icon,
  Delete02Icon,
  Share08Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { RoleBadge } from "@/components/shared/role-badge"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Separator } from "@/components/ui/separator"
import { apiFetch } from "@/lib/api-client"
import type {
  Collaborator,
  DocumentAccessRole,
  DocumentDetail,
  ShareableRole,
  UserSummary,
} from "@/types"

interface ShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: string
  documentTitle: string
  owner: UserSummary
  shares: Collaborator[]
  accessRole: DocumentAccessRole
  workspaceUsers: UserSummary[]
  onUpdated: (doc: DocumentDetail) => void
}

export function ShareDialog({
  open,
  onOpenChange,
  documentId,
  documentTitle,
  owner,
  shares,
  accessRole,
  workspaceUsers,
  onUpdated,
}: ShareDialogProps) {
  const isOwner = accessRole === "owner"
  const [targetEmail, setTargetEmail] = useState("")
  const [role, setRole] = useState<ShareableRole>("editor")
  const [saving, setSaving] = useState(false)

  const unsharedMembers = workspaceUsers.filter(
    (u) =>
      u.id !== owner.id && !shares.some((existing) => existing.user.id === u.id)
  )

  async function handleInvite(emailOrId: {
    targetEmail?: string
    targetUserId?: string
  }, chosenRole: ShareableRole) {
    setSaving(true)
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        `/api/v1/documents/${documentId}/shares`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...emailOrId, role: chosenRole }),
        }
      )
      onUpdated(res.document)
      setTargetEmail("")
      toast.success("Collaborator access updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not share document")
    } finally {
      setSaving(false)
    }
  }

  async function handleRevoke(userId: string) {
    setSaving(true)
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        `/api/v1/documents/${documentId}/shares/${userId}`,
        { method: "DELETE" }
      )
      onUpdated(res.document)
      toast.success("Access revoked")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not revoke access")
    } finally {
      setSaving(false)
    }
  }

  async function handleCopyLink() {
    const url = `${window.location.origin}/documents/${documentId}`
    await navigator.clipboard.writeText(url)
    toast.success("Document link copied")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <HugeiconsIcon
              icon={Share08Icon}
              strokeWidth={2}
              className="size-5 text-primary"
            />
            <span className="truncate">Share &ldquo;{documentTitle}&rdquo;</span>
          </DialogTitle>
          <DialogDescription>
            {isOwner
              ? "Grant Editor or Viewer permissions to workspace members."
              : "Collaborators with access to this document."}
          </DialogDescription>
        </DialogHeader>

        {isOwner && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!targetEmail.trim()) return
                handleInvite({ targetEmail: targetEmail.trim() }, role)
              }}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="share-email">Invite by email</Label>
                <Input
                  id="share-email"
                  type="email"
                  placeholder="bob@ajaia.dev"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-28 space-y-1.5">
                <Label htmlFor="share-role">Role</Label>
                <Select
                  value={role}
                  onValueChange={(v) => setRole(v as ShareableRole)}
                >
                  <SelectTrigger id="share-role" className="w-full">
                    <SelectValue>
                      {role === "editor" ? "Editor" : "Viewer"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={saving || !targetEmail.trim()}>
                <HugeiconsIcon icon={UserAdd01Icon} strokeWidth={2} />
                <span>Share</span>
              </Button>
            </form>

            {unsharedMembers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground me-1">
                  Quick add:
                </span>
                {unsharedMembers.map((member) => (
                  <Button
                    key={member.id}
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={saving}
                    onClick={() =>
                      handleInvite({ targetUserId: member.id }, role)
                    }
                    className="gap-1.5"
                  >
                    <UserAvatar user={member} size="sm" className="size-4" />
                    <span>{member.name}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        <Separator />

        <div className="space-y-3">
          <div className="text-xs font-medium text-muted-foreground">
            People with access
          </div>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pe-1">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/40 p-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar user={owner} size="default" online />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{owner.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {owner.email}
                  </div>
                </div>
              </div>
              <RoleBadge role="owner" />
            </div>

            {shares.map((share) => (
              <div
                key={share.user.id}
                className="flex items-center justify-between gap-2 rounded-2xl border p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar user={share.user} size="default" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {share.user.name}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {share.user.email}
                    </div>
                  </div>
                </div>

                {isOwner ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Select
                      value={share.role}
                      disabled={saving}
                      onValueChange={(nextRole) =>
                        handleInvite(
                          { targetUserId: share.user.id },
                          nextRole as ShareableRole
                        )
                      }
                    >
                      <SelectTrigger size="sm" className="w-24">
                        <SelectValue>
                          {share.role === "editor" ? "Editor" : "Viewer"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="editor">Editor</SelectItem>
                        <SelectItem value="viewer">Viewer</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={saving}
                      onClick={() => handleRevoke(share.user.id)}
                      aria-label={`Remove ${share.user.name}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
                    </Button>
                  </div>
                ) : (
                  <RoleBadge role={share.role} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
          >
            <HugeiconsIcon icon={Copy01Icon} strokeWidth={2} />
            <span>Copy link</span>
          </Button>
          <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
