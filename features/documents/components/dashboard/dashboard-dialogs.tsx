"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type {
  DocumentDetail,
  DocumentSummary,
  FolderSummary,
  UserSummary,
} from "@/types"
import { CommandSearch } from "../command-search"
import { CreateFolderDialog } from "../create-folder-dialog"
import { ImportFileDialog } from "../import-file-dialog"
import { MoveFolderDialog } from "../move-folder-dialog"
import { RenameDialog } from "../rename-dialog"
import { ShareDialog } from "../share-dialog"

interface DashboardDialogsProps {
  documents: DocumentSummary[]
  folders: FolderSummary[]
  selectedFolderId: string | null
  workspaceUsers: UserSummary[]
  importOpen: boolean
  createFolderOpen: boolean
  moveTarget: DocumentSummary | null
  renameTarget: DocumentSummary | null
  shareDetail: DocumentDetail | null
  deleteTarget: DocumentSummary | null
  onCreateDocument: () => void
  onImportOpenChange: (open: boolean) => void
  onCreateFolderOpenChange: (open: boolean) => void
  onCloseMove: () => void
  onCloseRename: () => void
  onCloseShare: () => void
  onUpdateShareDetail: (detail: DocumentDetail) => void
  onCloseDelete: () => void
  onConfirmDelete: () => void
  onRefresh: () => void
  onNavigateDocument: (docId: string) => void
}

export function DashboardDialogs({
  documents,
  folders,
  selectedFolderId,
  workspaceUsers,
  importOpen,
  createFolderOpen,
  moveTarget,
  renameTarget,
  shareDetail,
  deleteTarget,
  onCreateDocument,
  onImportOpenChange,
  onCreateFolderOpenChange,
  onCloseMove,
  onCloseRename,
  onCloseShare,
  onUpdateShareDetail,
  onCloseDelete,
  onConfirmDelete,
  onRefresh,
  onNavigateDocument,
}: DashboardDialogsProps) {
  return (
    <>
      <CommandSearch
        documents={documents}
        onCreateDocument={onCreateDocument}
        onOpenImport={() => onImportOpenChange(true)}
      />

      <ImportFileDialog
        key={selectedFolderId ?? "all"}
        open={importOpen}
        onOpenChange={onImportOpenChange}
        mode="document"
        folders={folders}
        defaultFolderId={selectedFolderId}
        onCreatedDocument={(doc) => onNavigateDocument(doc.id)}
      />

      <CreateFolderDialog
        open={createFolderOpen}
        onOpenChange={onCreateFolderOpenChange}
        onCreated={onRefresh}
      />

      {moveTarget && (
        <MoveFolderDialog
          key={moveTarget.id}
          open={Boolean(moveTarget)}
          onOpenChange={(open) => {
            if (!open) onCloseMove()
          }}
          documentId={moveTarget.id}
          documentTitle={moveTarget.title}
          currentFolderId={moveTarget.folderId}
          folders={folders}
          onMoved={onRefresh}
        />
      )}

      {renameTarget && (
        <RenameDialog
          key={renameTarget.id}
          open={Boolean(renameTarget)}
          onOpenChange={(open) => {
            if (!open) onCloseRename()
          }}
          documentId={renameTarget.id}
          currentTitle={renameTarget.title}
          onRenamed={onRefresh}
        />
      )}

      {shareDetail && (
        <ShareDialog
          open={Boolean(shareDetail)}
          onOpenChange={(open) => {
            if (!open) onCloseShare()
          }}
          documentId={shareDetail.id}
          documentTitle={shareDetail.title}
          owner={shareDetail.owner}
          shares={shareDetail.shares}
          accessRole={shareDetail.accessRole}
          workspaceUsers={workspaceUsers}
          onUpdated={(updated) => {
            onUpdateShareDetail(updated)
            onRefresh()
          }}
        />
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) onCloseDelete()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes &ldquo;{deleteTarget?.title}&rdquo; and
              revokes access for all collaborators.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onConfirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
