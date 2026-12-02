"use client"

import type { MouseEvent } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  FileImportIcon,
  Folder01Icon,
  Home01Icon,
  Share08Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { apiFetch } from "@/lib/api-client"
import { useWorkspaceStore, type WorkspaceScope } from "@/stores/workspace-store"
import type {
  DocumentSummary,
  FolderSummary,
  UserSummary,
  WorkspaceCounts,
} from "@/types"
import { CollapsibleSidebarSection } from "./sidebar/collapsible-sidebar-section"
import { SidebarCollaboratorsGroup } from "./sidebar/sidebar-collaborators-group"
import { SidebarFoldersGroup } from "./sidebar/sidebar-folders-group"

interface WorkspaceSidebarProps {
  currentUser: UserSummary
  workspaceUsers: UserSummary[]
  documents: DocumentSummary[]
  folders: FolderSummary[]
  counts: WorkspaceCounts
  onOpenImport?: () => void
  onCreateDocument?: () => void
  onOpenCreateFolder?: () => void
  onFolderDeleted?: () => void
}

export function WorkspaceSidebar({
  currentUser,
  workspaceUsers,
  documents,
  folders,
  counts,
  onOpenImport,
  onCreateDocument,
  onOpenCreateFolder,
  onFolderDeleted,
}: WorkspaceSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const {
    scope,
    setScope,
    selectedFolderId,
    setSelectedFolderId,
    collapsedSections,
    toggleSidebarSection,
  } = useWorkspaceStore()

  function handleSelectScope(nextScope: WorkspaceScope) {
    setScope(nextScope)
    setSelectedFolderId(null)
    if (pathname !== "/documents") {
      router.push("/documents")
    }
  }

  function handleSelectFolder(folderId: string) {
    const next = selectedFolderId === folderId ? null : folderId
    setSelectedFolderId(next)
    setScope("all")
    if (pathname !== "/documents") {
      router.push("/documents")
    }
  }

  async function handleDeleteFolder(folder: FolderSummary, e: MouseEvent) {
    e.stopPropagation()
    try {
      await apiFetch(`/api/v1/folders/${folder.id}`, { method: "DELETE" })
      if (selectedFolderId === folder.id) {
        setSelectedFolderId(null)
      }
      toast.success(`Deleted folder "${folder.name}"`)
      onFolderDeleted?.()
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete folder")
    }
  }

  async function handleQuickSwitch(user: UserSummary) {
    if (user.id === currentUser.id) return
    try {
      await apiFetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      })
      toast.success(`Switched to ${user.name}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to switch user")
    }
  }

  const navViews: Array<{
    id: WorkspaceScope
    label: string
    count: number
    dotColor: string
    icon: typeof Home01Icon
  }> = [
    {
      id: "all",
      label: "All Documents",
      count: counts.all,
      dotColor: "bg-indigo-500",
      icon: Home01Icon,
    },
    {
      id: "owned",
      label: "Owned by me",
      count: counts.owned,
      dotColor: "bg-emerald-500",
      icon: Folder01Icon,
    },
    {
      id: "shared",
      label: "Shared with me",
      count: counts.shared,
      dotColor: "bg-amber-500",
      icon: Share08Icon,
    },
  ]

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader className="gap-3 p-3">
        <Link
          href="/documents"
          onClick={() => setSelectedFolderId(null)}
          className="flex items-center gap-2.5 rounded-2xl px-1.5 py-1 transition-all duration-150 hover:bg-sidebar-accent active:scale-[0.98]"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <HugeiconsIcon
              icon={SparklesIcon}
              strokeWidth={2}
              className="size-4"
            />
          </div>
          <div className="min-w-0 flex-1 transition-opacity duration-200 group-data-[collapsible=icon]:hidden">
            <div className="truncate font-heading text-sm font-semibold">
              Ajaia Workspace
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              Team Docs &amp; Drafts
            </div>
          </div>
        </Link>

        {(onCreateDocument || onOpenImport) && (
          <div className="flex items-center gap-1.5 group-data-[collapsible=icon]:hidden">
            {onCreateDocument && (
              <Button
                size="sm"
                className="flex-1 justify-start transition-transform duration-100 active:scale-95"
                onClick={onCreateDocument}
              >
                <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
                <span>New Doc</span>
              </Button>
            )}
            {onOpenImport && (
              <Button
                size="icon-sm"
                variant="outline"
                onClick={onOpenImport}
                aria-label="Import file"
                title="Import .txt, .md, or .docx"
                className="transition-transform duration-100 active:scale-95"
              >
                <HugeiconsIcon icon={FileImportIcon} strokeWidth={2} />
              </Button>
            )}
          </div>
        )}
      </SidebarHeader>

      <SidebarContent>
        <CollapsibleSidebarSection
          id="library"
          title="Library"
          count={counts.all}
          countTitle={`${counts.all} accessible documents`}
          itemCount={navViews.length}
          visibleThreshold={4}
          maxHeightClass="max-h-36"
          collapsed={collapsedSections.library}
          onToggleCollapse={() => toggleSidebarSection("library")}
        >
          <SidebarMenu>
            {navViews.map((item) => {
              const isActive =
                pathname === "/documents" &&
                scope === item.id &&
                selectedFolderId === null
              return (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={isActive}
                    tooltip={item.label}
                    onClick={() => handleSelectScope(item.id)}
                    className="transition-all duration-150 active:scale-[0.98]"
                  >
                    <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                    <span className="flex items-center gap-2">
                      <span
                        className={`size-1.5 rounded-full ${item.dotColor}`}
                      />
                      {item.label}
                    </span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>{item.count}</SidebarMenuBadge>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </CollapsibleSidebarSection>

        <SidebarSeparator />

        <SidebarFoldersGroup
          folders={folders}
          documents={documents}
          currentUserId={currentUser.id}
          pathname={pathname}
          selectedFolderId={selectedFolderId}
          collapsed={collapsedSections.folders}
          onToggleCollapse={() => toggleSidebarSection("folders")}
          onSelectFolder={handleSelectFolder}
          onOpenCreateFolder={onOpenCreateFolder}
          onDeleteFolder={(folder, e) => void handleDeleteFolder(folder, e)}
        />

        <SidebarSeparator />

        <SidebarCollaboratorsGroup
          workspaceUsers={workspaceUsers}
          currentUserId={currentUser.id}
          collapsed={collapsedSections.collaborators}
          onToggleCollapse={() => toggleSidebarSection("collaborators")}
          onQuickSwitch={(user) => void handleQuickSwitch(user)}
        />
      </SidebarContent>

      <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
        <div className="rounded-2xl border bg-card p-3 text-xs">
          <div className="font-medium">Imports &amp; Exports</div>
          <div className="mt-1 text-muted-foreground">
            Import <code className="font-mono">.txt</code>,{" "}
            <code className="font-mono">.md</code>,{" "}
            <code className="font-mono">.docx</code> · Export{" "}
            <code className="font-mono">.docx</code>,{" "}
            <code className="font-mono">.pdf</code>,{" "}
            <code className="font-mono">.md</code>.
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
