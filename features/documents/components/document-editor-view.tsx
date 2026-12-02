"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { siteConfig } from "@/config/site"
import {
  canEditDocumentContent,
  canRenameDocument,
} from "@/features/documents/permissions"
import { apiFetch } from "@/lib/api-client"
import { triggerFileDownload } from "@/lib/download"
import { formatRelativeTime } from "@/lib/format"
import { useWorkspaceStore } from "@/stores/workspace-store"
import type {
  DocumentDetail,
  DocumentStatus,
  DocumentSummary,
  FolderSummary,
  UserSummary,
  WorkspaceCounts,
} from "@/types"
import { CommandSearch } from "./command-search"
import { CreateFolderDialog } from "./create-folder-dialog"
import { DocumentEditorHeader } from "./editor/document-editor-header"
import { DocumentInspectorPanel } from "./editor/document-inspector-panel"
import { DocumentMetaHeader } from "./editor/document-meta-header"
import { ImportFileDialog } from "./import-file-dialog"
import { ShareDialog } from "./share-dialog"
import { TipTapEditor } from "./tiptap-editor"
import { WorkspaceSidebar } from "./workspace-sidebar"

interface DocumentEditorViewProps {
  currentUser: UserSummary
  workspaceUsers: UserSummary[]
  initialDocument: DocumentDetail
  sidebarDocuments: DocumentSummary[]
  folders: FolderSummary[]
  counts: WorkspaceCounts
}

export function DocumentEditorView({
  currentUser,
  workspaceUsers,
  initialDocument,
  sidebarDocuments,
  folders: initialFolders,
  counts,
}: DocumentEditorViewProps) {
  const router = useRouter()
  const { inspectorOpen, setInspectorOpen, saveStatus, setSaveStatus } =
    useWorkspaceStore()

  const [doc, setDoc] = useState<DocumentDetail>(initialDocument)
  const [folders, setFolders] = useState<FolderSummary[]>(initialFolders)
  const [titleDraft, setTitleDraft] = useState(initialDocument.title)
  const [shareOpen, setShareOpen] = useState(false)
  const [importFragmentOpen, setImportFragmentOpen] = useState(false)
  const [createFolderOpen, setCreateFolderOpen] = useState(false)
  const [liveWordCount, setLiveWordCount] = useState(initialDocument.wordCount)

  const pendingPatchRef = useRef<{
    title?: string
    contentJson?: Record<string, unknown>
    contentHtml?: string
  }>({})
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const insertHtmlRef = useRef<((html: string) => void) | null>(null)

  const isOwner = canRenameDocument(doc.accessRole)
  const isEditable = canEditDocumentContent(doc.accessRole)

  const flushSave = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const patch = pendingPatchRef.current
    if (Object.keys(patch).length === 0) {
      return
    }
    pendingPatchRef.current = {}
    setSaveStatus("saving")
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        `/api/v1/documents/${doc.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      )
      setDoc(res.document)
      setSaveStatus("saved")
    } catch (err) {
      setSaveStatus("error")
      toast.error(err instanceof Error ? err.message : "Failed to save changes")
    }
  }, [doc.id, setSaveStatus])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  function schedulePatch(patch: {
    title?: string
    contentJson?: Record<string, unknown>
    contentHtml?: string
  }) {
    pendingPatchRef.current = { ...pendingPatchRef.current, ...patch }
    setSaveStatus("unsaved")
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      void flushSave()
    }, siteConfig.autosaveDebounceMs)
  }

  async function handleMetaUpdate(meta: {
    folderId?: string | null
    status?: DocumentStatus
  }) {
    if (!isOwner) return
    setSaveStatus("saving")
    try {
      const res = await apiFetch<{ document: DocumentDetail }>(
        `/api/v1/documents/${doc.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(meta),
        }
      )
      setDoc(res.document)
      setSaveStatus("saved")
      if (meta.folderId !== undefined) {
        toast.success(
          res.document.folder
            ? `Moved to "${res.document.folder.name}"`
            : "Moved to Unfiled"
        )
        router.refresh()
      }
    } catch (err) {
      setSaveStatus("error")
      toast.error(err instanceof Error ? err.message : "Update failed")
    }
  }

  function handleTitleChange(nextTitle: string) {
    setTitleDraft(nextTitle)
    if (!isOwner || !nextTitle.trim()) return
    schedulePatch({ title: nextTitle.trim() })
  }

  async function handleExport(format: "docx" | "pdf" | "md") {
    if (Object.keys(pendingPatchRef.current).length > 0) {
      await flushSave()
    }
    triggerFileDownload(`/api/v1/documents/${doc.id}/export?format=${format}`)
    toast.success(`Downloading .${format} file`)
  }

  return (
    <SidebarProvider>
      <WorkspaceSidebar
        currentUser={currentUser}
        workspaceUsers={workspaceUsers}
        documents={sidebarDocuments}
        folders={folders}
        counts={counts}
        onOpenCreateFolder={() => setCreateFolderOpen(true)}
      />

      <SidebarInset className="min-w-0 overflow-x-clip bg-muted/35">
        <DocumentEditorHeader
          currentUser={currentUser}
          workspaceUsers={workspaceUsers}
          title={titleDraft || doc.title}
          folder={doc.folder}
          isOwner={isOwner}
          isEditable={isEditable}
          collaborators={doc.collaborators}
          saveStatus={saveStatus}
          inspectorOpen={inspectorOpen}
          onSave={() => void flushSave()}
          onExport={(format) => void handleExport(format)}
          onOpenShare={() => setShareOpen(true)}
          onToggleInspector={() => setInspectorOpen(!inspectorOpen)}
        />

        <div className="flex-1 p-4 sm:p-6">
          <div className="mx-auto flex max-w-6xl flex-col md:flex-row md:items-start">
            <Card className="animate-fade-up min-w-0 flex-1 overflow-visible rounded-3xl shadow-xs transition-[width,flex-basis,max-width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
              <DocumentMetaHeader
                doc={doc}
                folders={folders}
                titleDraft={titleDraft}
                isOwner={isOwner}
                onTitleChange={handleTitleChange}
                onTitleBlur={() => {
                  if (!titleDraft.trim()) {
                    setTitleDraft(doc.title)
                  } else if (titleDraft.trim() !== doc.title) {
                    void flushSave()
                  }
                }}
                onMetaUpdate={(meta) => void handleMetaUpdate(meta)}
              />

              <CardContent className="pt-6">
                <TipTapEditor
                  key={doc.id}
                  initialJson={doc.contentJson}
                  initialHtml={doc.contentHtml}
                  editable={isEditable}
                  insertHtmlRef={insertHtmlRef}
                  onOpenImportFragment={() => setImportFragmentOpen(true)}
                  onRequestSave={() => void flushSave()}
                  onContentChange={({ contentJson, contentHtml, wordCount }) => {
                    setLiveWordCount(wordCount)
                    schedulePatch({ contentJson, contentHtml })
                  }}
                />
              </CardContent>

              <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <UserAvatar user={doc.owner} size="sm" online />
                  <span>
                    Owned by{" "}
                    <strong className="font-medium text-foreground">
                      {isOwner ? "You" : doc.owner.name}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span>{liveWordCount} words</span>
                  <span>·</span>
                  <span>Last updated {formatRelativeTime(doc.updatedAt)}</span>
                </div>
              </CardFooter>
            </Card>

            <DocumentInspectorPanel
              doc={doc}
              isOwner={isOwner}
              open={inspectorOpen}
              onOpenShare={() => setShareOpen(true)}
            />
          </div>
        </div>
      </SidebarInset>

      <CommandSearch documents={sidebarDocuments} />

      <CreateFolderDialog
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
        onCreated={(folder) => setFolders((prev) => [...prev, folder])}
      />

      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        documentId={doc.id}
        documentTitle={doc.title}
        owner={doc.owner}
        shares={doc.shares}
        accessRole={doc.accessRole}
        workspaceUsers={workspaceUsers}
        onUpdated={(updated) => {
          setDoc(updated)
          router.refresh()
        }}
      />

      <ImportFileDialog
        open={importFragmentOpen}
        onOpenChange={setImportFragmentOpen}
        mode="fragment"
        onImportedFragment={({ contentHtml }) => {
          insertHtmlRef.current?.(contentHtml)
        }}
      />
    </SidebarProvider>
  )
}
