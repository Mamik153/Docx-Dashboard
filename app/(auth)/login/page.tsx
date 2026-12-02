import { LoginView } from "@/features/auth/components/login-view"
import { listWorkspaceUsers } from "@/features/auth/service"
import { getDb } from "@/lib/db"

export const dynamic = "force-dynamic"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const db = await getDb()
  const users = await listWorkspaceUsers(db)

  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//") ? next : "/documents"

  return <LoginView users={users} nextPath={safeNext} />
}
