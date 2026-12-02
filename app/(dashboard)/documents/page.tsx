import { redirect } from "next/navigation"

import { getOptionalSessionUser } from "@/features/auth/server"
import { listWorkspaceUsers } from "@/features/auth/service"
import { DashboardView } from "@/features/documents/components/dashboard-view"
import { listDocumentsForUser } from "@/features/documents/service"
import { getDb } from "@/lib/db"

export const dynamic = "force-dynamic"

export default async function DocumentsDashboardPage() {
  const user = await getOptionalSessionUser()
  if (!user) {
    redirect("/login?next=/documents")
  }

  const db = await getDb()
  const [workspaceUsers, listing] = await Promise.all([
    listWorkspaceUsers(db),
    listDocumentsForUser(db, user.id),
  ])

  return (
    <DashboardView
      key={user.id}
      currentUser={user}
      workspaceUsers={workspaceUsers}
      initialDocuments={listing.documents}
      initialFolders={listing.folders}
      initialCounts={listing.counts}
      initialActivities={listing.recentActivities}
    />
  )
}
