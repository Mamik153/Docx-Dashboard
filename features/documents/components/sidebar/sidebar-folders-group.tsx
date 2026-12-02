"use client"

import { useState, type MouseEvent } from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  Delete02Icon,
  File01Icon,
  FolderAddIcon,
} from "@hugeicons/core-free-icons"

import { UserAvatar } from "@/components/shared/user-avatar"
import { AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import type { DocumentSummary, FolderSummary } from "@/types"
import { CollapsibleSidebarSection } from "./collapsible-sidebar-section"

const DEFAULT_SEEDED_FOLDER_IDS = new Set([
  "folder_product",
  "folder_engineering",
  "folder_design",
  "folder_operations",
])

interface SidebarFoldersGroupProps {
  folders: FolderSummary[]
  documents: DocumentSummary[]
  currentUserId: string
  pathname: string
  selectedFolderId: string | null
  collapsed: boolean
  onToggleCollapse: () => void
  onSelectFolder: (folderId: string) => void
  onOpenCreateFolder?: () => void
  onDeleteFolder: (folder: FolderSummary, e: MouseEvent) => void
}

export function SidebarFoldersGroup({
  folders,
  documents,
  currentUserId,
  pathname,
  selectedFolderId,
  collapsed,
  onToggleCollapse,
  onSelectFolder,
  onOpenCreateFolder,
  onDeleteFolder,
}: SidebarFoldersGroupProps) {
  const [expandedFolders, setExpandedFolders] = useState<
    Record<string, boolean>
  >({})

  function handleSelectFolder(folderId: string) {
    setExpandedFolders((prev) => ({ ...prev, [folderId]: true }))
    onSelectFolder(folderId)
  }

  function toggleFolderExpand(folderId: string, e: MouseEvent) {
    e.stopPropagation()
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }))
  }

  const createFolderAction = onOpenCreateFolder ? (
    <button
      type="button"
      title="Create new folder"
      aria-label="Create new folder"
      onClick={onOpenCreateFolder}
      className="flex size-5 items-center justify-center rounded-md text-sidebar-foreground/75 transition-transform duration-150 hover:scale-110 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none active:scale-95"
    >
      <HugeiconsIcon icon={FolderAddIcon} strokeWidth={2} className="size-3.5" />
    </button>
  ) : undefined

  return (
    <CollapsibleSidebarSection
      id="folders"
      title="Folders"
      count={folders.length}
      countTitle={`${folders.length} workspace ${folders.length === 1 ? "folder" : "folders"}`}
      itemCount={folders.length}
      visibleThreshold={4}
      maxHeightClass="max-h-[11.5rem]"
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      headerAction={createFolderAction}
    >
      <SidebarMenu>
        {folders.map((folder) => {
          const isSelected =
            pathname === "/documents" && selectedFolderId === folder.id
          const isExpanded = Boolean(expandedFolders[folder.id])
          const folderDocs = documents.filter((d) => d.folderId === folder.id)
          const canDelete =
            !DEFAULT_SEEDED_FOLDER_IDS.has(folder.id) &&
            folder.createdBy === currentUserId

          return (
            <SidebarMenuItem key={folder.id}>
              <div className="group/folder relative flex items-center">
                <SidebarMenuButton
                  isActive={isSelected}
                  tooltip={folder.name}
                  onClick={() => handleSelectFolder(folder.id)}
                  className="pe-12 transition-all duration-150 active:scale-[0.98]"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: folder.color }}
                  />
                  <span className="truncate">{folder.name}</span>
                </SidebarMenuButton>
                <div className="absolute end-1.5 flex items-center gap-0.5 group-data-[collapsible=icon]:hidden">
                  {canDelete && (
                    <button
                      type="button"
                      onClick={(e) => onDeleteFolder(folder, e)}
                      aria-label={`Delete ${folder.name}`}
                      className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity group-hover/folder:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                    >
                      <HugeiconsIcon
                        icon={Delete02Icon}
                        strokeWidth={2}
                        className="size-3"
                      />
                    </button>
                  )}
                  <span className="px-1 text-xs text-muted-foreground tabular-nums">
                    {folder.documentCount}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => toggleFolderExpand(folder.id, e)}
                    aria-label={`Toggle ${folder.name} documents`}
                    className="rounded-md p-0.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                  >
                    <HugeiconsIcon
                      icon={isExpanded ? ChevronDownIcon : ChevronRightIcon}
                      strokeWidth={2}
                      className="size-3.5 transition-transform duration-150"
                    />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div
                  className={cn(
                    "animate-fade-in ms-4 mt-0.5 space-y-0.5 border-s ps-2 group-data-[collapsible=icon]:hidden",
                    folderDocs.length > 4 &&
                      "max-h-36 overflow-y-auto overscroll-contain pe-1"
                  )}
                >
                  {folderDocs.length === 0 ? (
                    <div className="px-2 py-1 text-[11px] text-muted-foreground">
                      Empty folder
                    </div>
                  ) : (
                    folderDocs.map((doc) => (
                      <Link
                        key={doc.id}
                        href={`/documents/${doc.id}`}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors duration-150 hover:bg-sidebar-accent",
                          pathname === `/documents/${doc.id}` &&
                            "bg-sidebar-accent font-medium text-primary"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <HugeiconsIcon
                            icon={File01Icon}
                            strokeWidth={2}
                            className="size-3.5 shrink-0 text-muted-foreground"
                          />
                          <span className="truncate">{doc.title}</span>
                        </span>
                        {doc.collaborators.length > 0 && (
                          <AvatarGroup className="shrink-0">
                            {doc.collaborators.slice(0, 2).map((c) => (
                              <UserAvatar
                                key={c.id}
                                user={c}
                                size="sm"
                                className="size-3.5"
                              />
                            ))}
                            {doc.collaborators.length > 2 && (
                              <AvatarGroupCount className="size-3.5 text-[8px]">
                                +{doc.collaborators.length - 2}
                              </AvatarGroupCount>
                            )}
                          </AvatarGroup>
                        )}
                      </Link>
                    ))
                  )}
                </div>
              )}
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </CollapsibleSidebarSection>
  )
}
