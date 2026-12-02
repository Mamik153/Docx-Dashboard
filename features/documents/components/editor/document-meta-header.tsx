"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { FileImportIcon } from "@hugeicons/core-free-icons"

import {
  CategoryBadge,
  RoleBadge,
  StatusBadge,
} from "@/components/shared/role-badge"
import { Badge } from "@/components/ui/badge"
import { CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { DocumentDetail, DocumentStatus, FolderSummary } from "@/types"

interface DocumentMetaHeaderProps {
  doc: DocumentDetail
  folders: FolderSummary[]
  titleDraft: string
  isOwner: boolean
  onTitleChange: (title: string) => void
  onTitleBlur: () => void
  onMetaUpdate: (meta: {
    folderId?: string | null
    status?: DocumentStatus
  }) => void
}

export function DocumentMetaHeader({
  doc,
  folders,
  titleDraft,
  isOwner,
  onTitleChange,
  onTitleBlur,
  onMetaUpdate,
}: DocumentMetaHeaderProps) {
  return (
    <CardHeader className="space-y-4 border-b pb-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <RoleBadge
            role={doc.accessRole}
            isShared={doc.accessRole !== "owner"}
          />
          {isOwner ? (
            <>
              <Select
                value={doc.folderId ?? "unfiled"}
                onValueChange={(v) =>
                  onMetaUpdate({
                    folderId: v === "unfiled" ? null : v,
                  })
                }
              >
                <SelectTrigger size="sm" className="h-6 text-xs">
                  <SelectValue>
                    {doc.folderId
                      ? (folders.find((f) => f.id === doc.folderId)?.name ??
                        doc.category)
                      : "Unfiled"}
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
              <Select
                value={doc.status}
                onValueChange={(v) =>
                  onMetaUpdate({ status: v as DocumentStatus })
                }
              >
                <SelectTrigger size="sm" className="h-6 text-xs">
                  <SelectValue>{doc.status}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Review">Review</SelectItem>
                  <SelectItem value="Complete">Complete</SelectItem>
                </SelectContent>
              </Select>
            </>
          ) : (
            <>
              <CategoryBadge
                category={doc.category}
                color={doc.folder?.color}
              />
              <StatusBadge status={doc.status} />
            </>
          )}
          {doc.sourceFileName && (
            <Badge variant="outline" className="gap-1 text-xs">
              <HugeiconsIcon
                icon={FileImportIcon}
                strokeWidth={2}
                className="size-3"
              />
              <span>{doc.sourceFileName}</span>
            </Badge>
          )}
        </div>
      </div>

      {isOwner ? (
        <Input
          value={titleDraft}
          onChange={(e) => onTitleChange(e.target.value)}
          onBlur={onTitleBlur}
          maxLength={120}
          placeholder="Untitled Document"
          aria-label="Document title"
          className="h-auto border-0 bg-transparent px-0 font-heading text-3xl font-bold tracking-tight shadow-none focus-visible:ring-0 sm:text-4xl md:text-5xl"
        />
      ) : (
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          {doc.title}
        </h1>
      )}
    </CardHeader>
  )
}
