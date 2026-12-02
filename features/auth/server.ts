import { getUserById } from "@/features/auth/service"
import { UnauthorizedError } from "@/lib/api-response"
import { getSessionUserId } from "@/lib/auth/session"
import { getDb } from "@/lib/db"
import type { UserSummary } from "@/types"

export async function getOptionalSessionUser(): Promise<UserSummary | null> {
  const userId = await getSessionUserId()
  if (!userId) return null

  const db = await getDb()
  return getUserById(db, userId)
}

export async function requireSessionUser(): Promise<UserSummary> {
  const user = await getOptionalSessionUser()
  if (!user) {
    throw new UnauthorizedError("Please sign in to access Ajaia Docs")
  }
  return user
}
