import { asc, eq } from "drizzle-orm"

import type { AppDatabase } from "@/lib/db"
import { documents, documentShares, folders } from "@/lib/db/schema"
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/api-response"
import type { CreateFolderInput } from "@/lib/validations/documents"
import type { FolderSummary } from "@/types"
import { canReadDocument, resolveDocumentAccess } from "./permissions"

export async function listFoldersForUser(
  db: AppDatabase,
  userId: string
): Promise<FolderSummary[]> {
  const [allFolders, allDocs, userShares] = await Promise.all([
    db.select().from(folders).orderBy(asc(folders.createdAt)),
    db
      .select({
        id: documents.id,
        ownerId: documents.ownerId,
        folderId: documents.folderId,
      })
      .from(documents),
    db
      .select({
        documentId: documentShares.documentId,
        role: documentShares.role,
      })
      .from(documentShares)
      .where(eq(documentShares.userId, userId)),
  ])

  const shareMap = new Map(userShares.map((s) => [s.documentId, s.role]))
  const countsByFolder = new Map<string, number>()

  for (const doc of allDocs) {
    if (!doc.folderId) continue
    const role = resolveDocumentAccess({
      ownerId: doc.ownerId,
      userId,
      shareRole: shareMap.get(doc.id) ?? null,
    })
    if (canReadDocument(role)) {
      countsByFolder.set(
        doc.folderId,
        (countsByFolder.get(doc.folderId) ?? 0) + 1
      )
    }
  }

  return allFolders.map((f) => ({
    id: f.id,
    name: f.name,
    color: f.color,
    createdBy: f.createdBy,
    documentCount: countsByFolder.get(f.id) ?? 0,
    createdAt: f.createdAt,
  }))
}

export async function createFolder(
  db: AppDatabase,
  userId: string,
  input: CreateFolderInput
): Promise<FolderSummary> {
  const existing = await db.select().from(folders)
  const normalizedName = input.name.trim().toLowerCase()
  if (existing.some((f) => f.name.trim().toLowerCase() === normalizedName)) {
    throw new ValidationError(
      `A folder named "${input.name.trim()}" already exists`
    )
  }

  const id = `folder_${crypto.randomUUID().slice(0, 8)}`
  const now = Date.now()
  await db.insert(folders).values({
    id,
    name: input.name.trim(),
    color: input.color,
    createdBy: userId,
    createdAt: now,
  })

  return {
    id,
    name: input.name.trim(),
    color: input.color,
    createdBy: userId,
    documentCount: 0,
    createdAt: now,
  }
}

export async function deleteFolder(
  db: AppDatabase,
  folderId: string,
  userId: string
): Promise<void> {
  const [folder] = await db
    .select()
    .from(folders)
    .where(eq(folders.id, folderId))
    .limit(1)

  if (!folder) {
    throw new NotFoundError("Folder not found")
  }

  const isSeedFolder = folder.id.startsWith("folder_") &&
    ["folder_product", "folder_engineering", "folder_design", "folder_operations"].includes(folder.id)

  if (isSeedFolder) {
    throw new ForbiddenError("Default workspace folders cannot be deleted")
  }

  if (folder.createdBy !== userId) {
    throw new ForbiddenError("Only the folder creator can delete this folder")
  }

  await db.delete(folders).where(eq(folders.id, folderId))
}
