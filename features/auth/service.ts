import { asc, eq } from "drizzle-orm"

import type { AppDatabase } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { NotFoundError } from "@/lib/api-response"
import type { LoginInput } from "@/lib/validations/auth"
import type { UserSummary } from "@/types"

const AVATAR_COLORS = [
  "#4f46e5",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
]

function pickAvatarColor(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

export async function listWorkspaceUsers(
  db: AppDatabase
): Promise<UserSummary[]> {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleTitle: users.roleTitle,
      avatarColor: users.avatarColor,
    })
    .from(users)
    .orderBy(asc(users.createdAt))

  return rows
}

export async function getUserById(
  db: AppDatabase,
  userId: string
): Promise<UserSummary | null> {
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleTitle: users.roleTitle,
      avatarColor: users.avatarColor,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  return user ?? null
}

export async function loginOrCreateUser(
  db: AppDatabase,
  input: LoginInput
): Promise<UserSummary> {
  if (input.userId) {
    const existing = await getUserById(db, input.userId)
    if (!existing) {
      throw new NotFoundError("Selected user account was not found")
    }
    return existing
  }

  const normalizedEmail = input.email!.toLowerCase()
  const [byEmail] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleTitle: users.roleTitle,
      avatarColor: users.avatarColor,
    })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1)

  if (byEmail) {
    return byEmail
  }

  const id = `user_${crypto.randomUUID().slice(0, 8)}`
  const fallbackName = normalizedEmail
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())

  const newUser = {
    id,
    name: input.name || fallbackName || "Workspace Member",
    email: normalizedEmail,
    roleTitle: input.roleTitle || "Collaborator",
    avatarColor: pickAvatarColor(normalizedEmail),
    createdAt: Date.now(),
  }

  await db.insert(users).values(newUser)

  return {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    roleTitle: newUser.roleTitle,
    avatarColor: newUser.avatarColor,
  }
}
