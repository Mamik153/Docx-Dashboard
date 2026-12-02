"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  FileImportIcon,
  FolderAddIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { UserSwitcher } from "@/features/auth/components/user-switcher"
import { cn } from "@/lib/utils"
import type { UserSummary } from "@/types"

interface DashboardHeaderProps {
  currentUser: UserSummary
  workspaceUsers: UserSummary[]
  creatingDoc: boolean
  onOpenCommandSearch: () => void
  onOpenCreateFolder: () => void
  onOpenImport: () => void
  onCreateDocument: () => void
}

export function DashboardHeader({
  currentUser,
  workspaceUsers,
  creatingDoc,
  onOpenCommandSearch,
  onOpenCreateFolder,
  onOpenImport,
  onCreateDocument,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <SidebarTrigger className="transition-transform duration-150 active:scale-90" />
        <button
          type="button"
          onClick={onOpenCommandSearch}
          className="flex h-9 w-full max-w-xs items-center justify-between gap-2 rounded-2xl border bg-muted/40 px-3 text-sm text-muted-foreground transition-all duration-150 hover:bg-muted/70 active:scale-[0.99]"
        >
          <span className="flex items-center gap-2 truncate">
            <HugeiconsIcon
              icon={Search01Icon}
              strokeWidth={2}
              className="size-4 shrink-0"
            />
            <span className="truncate">Search docs or jump to...</span>
          </span>
          <Kbd className="hidden sm:inline-flex">⌘F</Kbd>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenCreateFolder}
          className="hidden transition-transform duration-100 active:scale-95 xl:inline-flex"
        >
          <HugeiconsIcon icon={FolderAddIcon} strokeWidth={2} />
          <span>New Folder</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenImport}
          className="transition-transform duration-100 active:scale-95"
        >
          <HugeiconsIcon icon={FileImportIcon} strokeWidth={2} />
          <span className="hidden sm:inline">Import File</span>
        </Button>
        <Button
          size="sm"
          onClick={onCreateDocument}
          disabled={creatingDoc}
          className="transition-all duration-150 active:scale-95"
        >
          <HugeiconsIcon
            icon={Add01Icon}
            strokeWidth={2}
            className={cn(creatingDoc && "animate-spin")}
          />
          <span>{creatingDoc ? "Opening..." : "New Doc"}</span>
        </Button>
        <UserSwitcher currentUser={currentUser} users={workspaceUsers} />
      </div>
    </header>
  )
}
