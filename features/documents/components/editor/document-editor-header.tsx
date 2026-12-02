"use client"

import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkBadge01Icon,
  Clock01Icon,
  Download01Icon,
  PanelRightCloseIcon,
  PanelRightDashedIcon,
  Share08Icon,
} from "@hugeicons/core-free-icons"

import { UserAvatar } from "@/components/shared/user-avatar"
import { AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { UserSwitcher } from "@/features/auth/components/user-switcher"
import type { SaveStatus } from "@/stores/workspace-store"
import type { DocumentDetail, UserSummary } from "@/types"

interface DocumentEditorHeaderProps {
  currentUser: UserSummary
  workspaceUsers: UserSummary[]
  title: string
  folder: DocumentDetail["folder"]
  isOwner: boolean
  isEditable: boolean
  collaborators: UserSummary[]
  saveStatus: SaveStatus
  inspectorOpen: boolean
  onSave: () => void
  onExport: (format: "docx" | "pdf" | "md") => void
  onOpenShare: () => void
  onToggleInspector: () => void
}

const SAVE_STATUS_LABELS: Record<SaveStatus, string> = {
  saving: "Saving...",
  unsaved: "Unsaved",
  error: "Save failed",
  saved: "Saved",
}

export function DocumentEditorHeader({
  currentUser,
  workspaceUsers,
  title,
  folder,
  isOwner,
  isEditable,
  collaborators,
  saveStatus,
  inspectorOpen,
  onSave,
  onExport,
  onOpenShare,
  onToggleInspector,
}: DocumentEditorHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <SidebarTrigger className="transition-transform duration-150 active:scale-90" />
        <Breadcrumb className="hidden lg:flex">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/documents" />}>
                Home
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/documents" />}>
                {folder ? folder.name : isOwner ? "Owned" : "Shared"}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="max-w-[200px] truncate">
                {title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-2">
        <Badge
          variant={saveStatus === "error" ? "destructive" : "secondary"}
          className="gap-1.5 transition-colors duration-200"
        >
          {saveStatus === "saving" || saveStatus === "unsaved" ? (
            <span className="size-2 animate-pulse rounded-full bg-amber-500" />
          ) : (
            <HugeiconsIcon
              icon={saveStatus === "saved" ? CheckmarkBadge01Icon : Clock01Icon}
              strokeWidth={2}
              className="size-3.5"
            />
          )}
          <span>{SAVE_STATUS_LABELS[saveStatus]}</span>
        </Badge>

        {isEditable && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onSave}
            disabled={saveStatus === "saved" || saveStatus === "saving"}
            className="hidden transition-transform duration-100 active:scale-95 sm:inline-flex"
          >
            Save
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="transition-transform duration-100 active:scale-95"
              />
            }
          >
            <HugeiconsIcon icon={Download01Icon} strokeWidth={2} />
            <span className="hidden sm:inline">Download</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Export document</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onExport("docx")}>
                Word Document (.docx)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport("pdf")}>
                PDF Document (.pdf)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport("md")}>
                Markdown (.md)
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {collaborators.length > 0 && (
          <AvatarGroup className="hidden sm:flex">
            {collaborators.slice(0, 3).map((collab) => (
              <UserAvatar key={collab.id} user={collab} size="sm" />
            ))}
            {collaborators.length > 3 && (
              <AvatarGroupCount className="size-6 text-[10px]">
                +{collaborators.length - 3}
              </AvatarGroupCount>
            )}
          </AvatarGroup>
        )}

        <Button
          type="button"
          size="sm"
          onClick={onOpenShare}
          className="transition-transform duration-100 active:scale-95"
        >
          <HugeiconsIcon icon={Share08Icon} strokeWidth={2} />
          <span>Share</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onToggleInspector}
          aria-label="Toggle document details panel"
          title="Toggle details & activity"
          className="transition-transform duration-150 active:scale-90"
        >
          <HugeiconsIcon
            icon={inspectorOpen ? PanelRightCloseIcon : PanelRightDashedIcon}
            strokeWidth={2}
            className="transition-transform duration-200"
          />
        </Button>

        <UserSwitcher
          currentUser={currentUser}
          users={workspaceUsers}
          compact
        />
      </div>
    </header>
  )
}
