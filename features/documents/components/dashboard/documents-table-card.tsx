"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import {
  Delete02Icon,
  Download01Icon,
  File01Icon,
  FolderMoveToIcon,
  MoreHorizontalIcon,
  PencilEdit01Icon,
  Search01Icon,
  Share08Icon,
} from "@hugeicons/core-free-icons"

import { RoleBadge, StatusBadge } from "@/components/shared/role-badge"
import { UserAvatar } from "@/components/shared/user-avatar"
import { AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatRelativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { WorkspaceScope } from "@/stores/workspace-store"
import type { DocumentSummary, FolderSummary, WorkspaceCounts } from "@/types"

interface DocumentsTableCardProps {
  documents: DocumentSummary[]
  activeFolder: FolderSummary | null
  selectedFolderId: string | null
  scope: WorkspaceScope
  counts: WorkspaceCounts
  searchQuery: string
  deletingId: string | null
  onScopeChange: (scope: WorkspaceScope) => void
  onSearchChange: (query: string) => void
  onClearFolder: () => void
  onCreateDocument: () => void
  onOpenImport: () => void
  onOpenDocument: (docId: string) => void
  onOpenShare: (docId: string) => void
  onDownload: (docId: string, format: "docx" | "pdf" | "md") => void
  onMoveTarget: (doc: DocumentSummary) => void
  onRenameTarget: (doc: DocumentSummary) => void
  onDeleteTarget: (doc: DocumentSummary) => void
}

function DocumentRowActions({
  doc,
  isOwner,
  onOpenDocument,
  onOpenShare,
  onDownload,
  onMoveTarget,
  onRenameTarget,
  onDeleteTarget,
}: {
  doc: DocumentSummary
  isOwner: boolean
  onOpenDocument: (docId: string) => void
  onOpenShare: (docId: string) => void
  onDownload: (docId: string, format: "docx" | "pdf" | "md") => void
  onMoveTarget: (doc: DocumentSummary) => void
  onRenameTarget: (doc: DocumentSummary) => void
  onDeleteTarget: (doc: DocumentSummary) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${doc.title}`}
          />
        }
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onOpenDocument(doc.id)}>
          <HugeiconsIcon icon={File01Icon} strokeWidth={2} />
          <span>Open document</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenShare(doc.id)}>
          <HugeiconsIcon icon={Share08Icon} strokeWidth={2} />
          <span>{isOwner ? "Manage sharing" : "View collaborators"}</span>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <HugeiconsIcon icon={Download01Icon} strokeWidth={2} />
            <span>Download</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem onClick={() => onDownload(doc.id, "docx")}>
              Word (.docx)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDownload(doc.id, "pdf")}>
              PDF (.pdf)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDownload(doc.id, "md")}>
              Markdown (.md)
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        {isOwner && (
          <>
            <DropdownMenuItem onClick={() => onMoveTarget(doc)}>
              <HugeiconsIcon icon={FolderMoveToIcon} strokeWidth={2} />
              <span>Move to folder</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onRenameTarget(doc)}>
              <HugeiconsIcon icon={PencilEdit01Icon} strokeWidth={2} />
              <span>Rename</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDeleteTarget(doc)}
            >
              <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} />
              <span>Delete</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function DocumentsTableCard({
  documents,
  activeFolder,
  selectedFolderId,
  scope,
  counts,
  searchQuery,
  deletingId,
  onScopeChange,
  onSearchChange,
  onClearFolder,
  onCreateDocument,
  onOpenImport,
  onOpenDocument,
  onOpenShare,
  onDownload,
  onMoveTarget,
  onRenameTarget,
  onDeleteTarget,
}: DocumentsTableCardProps) {
  return (
    <Card
      className="animate-fade-up min-w-0 rounded-3xl shadow-xs"
      style={{ animationDelay: "120ms" }}
    >
      <CardHeader className="gap-4 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="font-heading text-lg font-semibold">
              {activeFolder
                ? `${activeFolder.name} Documents`
                : "All Documents"}
            </CardTitle>
            <CardDescription>
              Clear separation between your documents and files shared with you.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-56">
            <HugeiconsIcon
              icon={Search01Icon}
              strokeWidth={2}
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter documents..."
              className="ps-9"
              aria-label="Filter documents"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs
            value={scope}
            onValueChange={(v) => onScopeChange(v as WorkspaceScope)}
          >
            <TabsList>
              <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
              <TabsTrigger value="owned">
                Owned by me ({counts.owned})
              </TabsTrigger>
              <TabsTrigger value="shared">
                Shared with me ({counts.shared})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent className="px-0 pb-2">
        {documents.length === 0 ? (
          <Empty className="animate-fade-in my-6 border-none">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <HugeiconsIcon icon={File01Icon} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle>No documents match this view</EmptyTitle>
              <EmptyDescription>
                Create a blank draft, import a .txt / .md / .docx file, or clear
                active folder filters.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center gap-2">
              {selectedFolderId && (
                <Button size="sm" variant="outline" onClick={onClearFolder}>
                  Show all folders
                </Button>
              )}
              <Button size="sm" onClick={onCreateDocument}>
                New Doc
              </Button>
              <Button size="sm" variant="outline" onClick={onOpenImport}>
                Import File
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-5">Name</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Updated
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    Collaborators
                  </TableHead>
                  <TableHead>Access</TableHead>
                  <TableHead className="pe-5 text-end">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((doc) => {
                  const isOwner = doc.accessRole === "owner"
                  const isDeleting = deletingId === doc.id
                  return (
                    <TableRow
                      key={doc.id}
                      className={cn(
                        "group cursor-pointer transition-all duration-200",
                        isDeleting &&
                          "pointer-events-none -translate-x-2 scale-[0.98] opacity-0 rtl:translate-x-2"
                      )}
                      onClick={() => onOpenDocument(doc.id)}
                    >
                      <TableCell className="ps-5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground transition-transform duration-150 group-hover:scale-105 group-hover:text-primary">
                            <HugeiconsIcon
                              icon={File01Icon}
                              strokeWidth={2}
                              className="size-4"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="max-w-[165px] truncate font-medium transition-colors group-hover:text-primary 2xl:max-w-[220px]">
                              {doc.title}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                {doc.folder && (
                                  <span
                                    className="size-1.5 rounded-full"
                                    style={{
                                      backgroundColor: doc.folder.color,
                                    }}
                                  />
                                )}
                                {doc.category}
                              </span>
                              {doc.sourceFileName && (
                                <>
                                  <span>·</span>
                                  <span className="max-w-[100px] truncate">
                                    {doc.sourceFileName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <UserAvatar
                            user={doc.owner}
                            size="sm"
                            className="size-6"
                          />
                          <span className="text-sm">
                            {isOwner ? "You" : doc.owner.name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-xs whitespace-nowrap text-muted-foreground sm:table-cell">
                        {formatRelativeTime(doc.updatedAt)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {doc.collaborators.length > 0 ? (
                          <AvatarGroup className="transition-all duration-150 group-hover:-space-x-1">
                            {doc.collaborators.slice(0, 3).map((c) => (
                              <UserAvatar key={c.id} user={c} size="sm" />
                            ))}
                            {doc.collaborators.length > 3 && (
                              <AvatarGroupCount className="size-6 text-[10px]">
                                +{doc.collaborators.length - 3}
                              </AvatarGroupCount>
                            )}
                          </AvatarGroup>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Private
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1">
                          <RoleBadge
                            role={doc.accessRole}
                            isShared={!isOwner}
                          />
                          <StatusBadge status={doc.status} />
                        </div>
                      </TableCell>
                      <TableCell
                        className="pe-5 text-end"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DocumentRowActions
                          doc={doc}
                          isOwner={isOwner}
                          onOpenDocument={onOpenDocument}
                          onOpenShare={onOpenShare}
                          onDownload={onDownload}
                          onMoveTarget={onMoveTarget}
                          onRenameTarget={onRenameTarget}
                          onDeleteTarget={onDeleteTarget}
                        />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
