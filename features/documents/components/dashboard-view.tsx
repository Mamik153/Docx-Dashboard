"use client"

import { useMemo, useReducer } from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { apiFetch } from "@/lib/api-client"
import { triggerFileDownload } from "@/lib/download"
import { getFirstName } from "@/lib/format"
import { useWorkspaceStore } from "@/stores/workspace-store"
import type {
  ActivityItem,
  DocumentDetail,
  DocumentSummary,
  FolderSummary,
  UserSummary,
  WorkspaceCounts,
} from "@/types"
import { ActivityFeedCard } from "./dashboard/activity-feed-card"
import { DashboardDialogs } from "./dashboard/dashboard-dialogs"
import { DashboardHeader } from "./dashboard/dashboard-header"
import {
  createInitialDashboardState,
  dashboardReducer,
} from "./dashboard/dashboard-reducer"
import { DocumentsTableCard } from "./dashboard/documents-table-card"
import { RecentDocumentsSection } from "./dashboard/recent-documents-section"
import { WorkspaceChartCard } from "./workspace-chart-card"
import { WorkspaceSidebar } from "./workspace-sidebar"

interface DashboardViewProps {
  currentUser: UserSummary
  workspaceUsers: UserSummary[]
  initialDocuments: DocumentSummary[]
  initialFolders: FolderSummary[]
  initialCounts: WorkspaceCounts
  initialActivities: ActivityItem[]
}

export function DashboardView({
  currentUser,
  workspaceUsers,
  initialDocuments,
  initialFolders,
  initialCounts,
  initialActivities,
}: DashboardViewProps) {
  const router = useRouter()
  const {
    scope,
    setScope,
    selectedFolderId,
    setSelectedFolderId,
    searchQuery,
    setSearchQuery,
    setCommandOpen,
  } = useWorkspaceStore()

  const [state, dispatch] = useReducer(
    dashboardReducer,
    {
      documents: initialDocuments,
      folders: initialFolders,
      counts: initialCounts,
      activities: initialActivities,
    },
    createInitialDashboardState
  )

  const {
    documents,
    folders,
    counts,
    activities,
    importOpen,
    createFolderOpen,
    creatingDoc,
    deletingId,
    renameTarget,
    moveTarget,
    deleteTarget,
    shareDetail,
  } = state

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId) ?? null,
    [folders, selectedFolderId]
  )

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return documents.filter((doc) => {
      if (scope === "owned" && doc.accessRole !== "owner") return false
      if (scope === "shared" && doc.accessRole === "owner") return false
      if (selectedFolderId && doc.folderId !== selectedFolderId) return false
      if (!q) return true
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.excerpt.toLowerCase().includes(q) ||
        doc.owner.name.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q)
      )
    })
  }, [documents, scope, selectedFolderId, searchQuery])

  const recentDocuments = useMemo(() => documents.slice(0, 4), [documents])
  const totalWords = useMemo(
    () => documents.reduce((acc, doc) => acc + doc.wordCount, 0),
    [documents]
  )

  async function refreshDashboard() {
    try {
      const data = await apiFetch<{
        documents: DocumentSummary[]
        folders: FolderSummary[]
        counts: WorkspaceCounts
        recentActivities: ActivityItem[]
      }>("/api/v1/documents")
      dispatch({
        type: "SYNC_WORKSPACE",
        payload: {
          documents: data.documents,
          folders: data.folders,
          counts: data.counts,
          activities: data.recentActivities,
        },
      })
    } catch {
      router.refresh()
    }
  }

  async function handleCreateDocument() {
    if (creatingDoc) return
    dispatch({ type: "SET_CREATING_DOC", creating: true })
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        "/api/v1/documents",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Untitled Document",
            folderId: selectedFolderId ?? undefined,
            category: activeFolder?.name ?? "Product",
            status: "Draft",
          }),
        }
      )
      toast.success("Opening new document...")
      router.push(`/documents/${res.document.id}`)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not create document"
      )
      dispatch({ type: "SET_CREATING_DOC", creating: false })
    }
  }

  async function handleOpenShare(docId: string) {
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        `/api/v1/documents/${docId}`
      )
      dispatch({ type: "SET_SHARE_DETAIL", detail: res.document })
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load sharing details"
      )
    }
  }

  function handleDownload(docId: string, format: "docx" | "pdf" | "md") {
    triggerFileDownload(`/api/v1/documents/${docId}/export?format=${format}`)
    toast.success(`Downloading .${format} export`)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    const target = deleteTarget
    dispatch({ type: "START_DELETE", documentId: target.id })

    try {
      await Promise.all([
        apiFetch(`/api/v1/documents/${target.id}`, { method: "DELETE" }),
        new Promise((resolve) => setTimeout(resolve, 220)),
      ])
      toast.success(`Deleted "${target.title}"`)
      dispatch({ type: "FINISH_DELETE" })
      await refreshDashboard()
    } catch (err) {
      dispatch({ type: "FINISH_DELETE" })
      toast.error(
        err instanceof Error ? err.message : "Could not delete document"
      )
    }
  }

  return (
    <SidebarProvider>
      <WorkspaceSidebar
        currentUser={currentUser}
        workspaceUsers={workspaceUsers}
        documents={documents}
        folders={folders}
        counts={counts}
        onOpenImport={() => dispatch({ type: "SET_IMPORT_OPEN", open: true })}
        onCreateDocument={handleCreateDocument}
        onOpenCreateFolder={() =>
          dispatch({ type: "SET_CREATE_FOLDER_OPEN", open: true })
        }
        onFolderDeleted={() => void refreshDashboard()}
      />

      <SidebarInset className="min-w-0 overflow-x-hidden bg-muted/30">
        <DashboardHeader
          currentUser={currentUser}
          workspaceUsers={workspaceUsers}
          creatingDoc={creatingDoc}
          onOpenCommandSearch={() => setCommandOpen(true)}
          onOpenCreateFolder={() =>
            dispatch({ type: "SET_CREATE_FOLDER_OPEN", open: true })
          }
          onOpenImport={() => dispatch({ type: "SET_IMPORT_OPEN", open: true })}
          onCreateDocument={handleCreateDocument}
        />

        <main className="flex-1 space-y-6 p-4 sm:p-6">
          <div className="animate-fade-up flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                Good morning, {getFirstName(currentUser.name)}!
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                You own {counts.owned}{" "}
                {counts.owned === 1 ? "document" : "documents"} and collaborate
                on {counts.shared} shared{" "}
                {counts.shared === 1 ? "draft" : "drafts"} across{" "}
                {folders.length} folders.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeFolder && (
                <Badge
                  variant="secondary"
                  className="animate-pop-in gap-1.5 px-3 py-1"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: activeFolder.color }}
                  />
                  <span>Folder: {activeFolder.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedFolderId(null)}
                    aria-label="Clear folder filter"
                    className="ms-1 rounded-full p-0.5 hover:bg-muted"
                  >
                    <HugeiconsIcon
                      icon={Cancel01Icon}
                      strokeWidth={2}
                      className="size-3"
                    />
                  </button>
                </Badge>
              )}
              <Badge
                variant="outline"
                className="gap-1.5 bg-background px-3 py-1"
              >
                <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                Signed in as {currentUser.name}
              </Badge>
            </div>
          </div>

          <RecentDocumentsSection
            documents={recentDocuments}
            currentUserId={currentUser.id}
            deletingId={deletingId}
          />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_288px]">
            <DocumentsTableCard
              documents={filteredDocuments}
              activeFolder={activeFolder}
              selectedFolderId={selectedFolderId}
              scope={scope}
              counts={counts}
              searchQuery={searchQuery}
              deletingId={deletingId}
              onScopeChange={setScope}
              onSearchChange={setSearchQuery}
              onClearFolder={() => setSelectedFolderId(null)}
              onCreateDocument={handleCreateDocument}
              onOpenImport={() =>
                dispatch({ type: "SET_IMPORT_OPEN", open: true })
              }
              onOpenDocument={(docId) => router.push(`/documents/${docId}`)}
              onOpenShare={handleOpenShare}
              onDownload={handleDownload}
              onMoveTarget={(doc) =>
                dispatch({ type: "SET_MOVE_TARGET", target: doc })
              }
              onRenameTarget={(doc) =>
                dispatch({ type: "SET_RENAME_TARGET", target: doc })
              }
              onDeleteTarget={(doc) =>
                dispatch({ type: "SET_DELETE_TARGET", target: doc })
              }
            />

            <div className="space-y-6">
              <ActivityFeedCard activities={activities} />
              <WorkspaceChartCard counts={counts} totalWords={totalWords} />
            </div>
          </div>
        </main>
      </SidebarInset>

      <DashboardDialogs
        documents={documents}
        folders={folders}
        selectedFolderId={selectedFolderId}
        workspaceUsers={workspaceUsers}
        importOpen={importOpen}
        createFolderOpen={createFolderOpen}
        moveTarget={moveTarget}
        renameTarget={renameTarget}
        shareDetail={shareDetail}
        deleteTarget={deleteTarget}
        onCreateDocument={handleCreateDocument}
        onImportOpenChange={(open) =>
          dispatch({ type: "SET_IMPORT_OPEN", open })
        }
        onCreateFolderOpenChange={(open) =>
          dispatch({ type: "SET_CREATE_FOLDER_OPEN", open })
        }
        onCloseMove={() => dispatch({ type: "SET_MOVE_TARGET", target: null })}
        onCloseRename={() =>
          dispatch({ type: "SET_RENAME_TARGET", target: null })
        }
        onCloseShare={() =>
          dispatch({ type: "SET_SHARE_DETAIL", detail: null })
        }
        onUpdateShareDetail={(detail) =>
          dispatch({ type: "SET_SHARE_DETAIL", detail })
        }
        onCloseDelete={() =>
          dispatch({ type: "SET_DELETE_TARGET", target: null })
        }
        onConfirmDelete={handleConfirmDelete}
        onRefresh={() => void refreshDashboard()}
        onNavigateDocument={(docId) => router.push(`/documents/${docId}`)}
      />
    </SidebarProvider>
  )
}
