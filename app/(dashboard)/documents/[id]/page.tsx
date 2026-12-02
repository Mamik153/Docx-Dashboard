import Link from "next/link"
import { redirect } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { LockIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { getOptionalSessionUser } from "@/features/auth/server"
import { listWorkspaceUsers } from "@/features/auth/service"
import { DocumentEditorView } from "@/features/documents/components/document-editor-view"
import {
  getDocumentForUser,
  listDocumentsForUser,
} from "@/features/documents/service"
import { AppError } from "@/lib/api-response"
import { getDb } from "@/lib/db"
import type { DocumentDetail } from "@/types"

export const dynamic = "force-dynamic"

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getOptionalSessionUser()
  if (!user) {
    redirect(`/login?next=/documents/${id}`)
  }

  const db = await getDb()
  const [workspaceUsers, listing] = await Promise.all([
    listWorkspaceUsers(db),
    listDocumentsForUser(db, user.id),
  ])

  let document: DocumentDetail | null = null
  let errorMessage: string | null = null

  try {
    document = await getDocumentForUser(db, id, user.id)
  } catch (err) {
    errorMessage =
      err instanceof AppError
        ? err.message
        : "This document could not be loaded."
  }

  if (!document || errorMessage) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-muted/35 p-6">
        <Empty className="max-w-md rounded-3xl border bg-card p-8 shadow-xs">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={LockIcon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>Document unavailable</EmptyTitle>
            <EmptyDescription>
              {errorMessage ?? "This document could not be loaded."} You are
              currently signed in as <strong>{user.name}</strong>.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button render={<Link href="/documents" />} nativeButton={false}>
              Back to Documents
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    )
  }

  return (
    <DocumentEditorView
      key={`${document.id}:${user.id}`}
      currentUser={user}
      workspaceUsers={workspaceUsers}
      initialDocument={document}
      sidebarDocuments={listing.documents}
      folders={listing.folders}
      counts={listing.counts}
    />
  )
}
