import { and, asc, desc, eq, inArray } from "drizzle-orm"

import type { AppDatabase } from "@/lib/db"
import {
  documentActivities,
  documents,
  documentShares,
  folders,
  users,
} from "@/lib/db/schema"
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/api-response"
import {
  htmlToPlainText,
  sanitizeDocumentHtml,
} from "@/lib/parsers/document-import"
import type {
  CreateDocumentInput,
  UpdateDocumentInput,
  UpsertShareInput,
} from "@/lib/validations/documents"
import type {
  ActivityItem,
  Collaborator,
  DocumentAccessRole,
  DocumentDetail,
  DocumentStatus,
  DocumentSummary,
  FolderSummary,
  UserSummary,
  WorkspaceCounts,
} from "@/types"
import { listFoldersForUser } from "./folders-service"
import {
  canDeleteDocument,
  canEditDocumentContent,
  canManageDocumentShares,
  canReadDocument,
  canRenameDocument,
  resolveDocumentAccess,
} from "./permissions"

function extractPlainTextFromTipTap(
  node: Record<string, unknown> | undefined
): string {
  if (!node) return ""
  const chunks: string[] = []
  if (typeof node.text === "string") {
    chunks.push(node.text)
  }
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      if (child && typeof child === "object") {
        const text = extractPlainTextFromTipTap(
          child as Record<string, unknown>
        )
        if (text) chunks.push(text)
      }
    }
  }
  return chunks.join(" ").replace(/\s+/g, " ").trim()
}

function buildExcerpt(text: string, maxLength = 140): string {
  const normalized = text.trim()
  if (!normalized) return "Empty draft — start writing to add content."
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`
}

async function getAccessContext(
  db: AppDatabase,
  documentId: string,
  userId: string
) {
  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, documentId))
    .limit(1)

  if (!doc) {
    throw new NotFoundError("Document not found")
  }

  const [share] = await db
    .select()
    .from(documentShares)
    .where(
      and(
        eq(documentShares.documentId, documentId),
        eq(documentShares.userId, userId)
      )
    )
    .limit(1)

  const accessRole = resolveDocumentAccess({
    ownerId: doc.ownerId,
    userId,
    shareRole: share?.role ?? null,
  })

  return { doc, share, accessRole }
}

async function logActivity(
  db: AppDatabase,
  params: {
    documentId: string
    actorId: string
    action: ActivityItem["action"]
    detail: string
  }
) {
  await db.insert(documentActivities).values({
    id: `act_${crypto.randomUUID().slice(0, 10)}`,
    documentId: params.documentId,
    actorId: params.actorId,
    action: params.action,
    detail: params.detail,
    createdAt: Date.now(),
  })
}

async function resolveTargetFolder(
  db: AppDatabase,
  folderId: string | null | undefined,
  fallbackCategory?: string
) {
  if (folderId === undefined) {
    return undefined
  }
  if (folderId === null) {
    return { folderId: null, category: fallbackCategory ?? "Unfiled" }
  }
  const [folder] = await db
    .select()
    .from(folders)
    .where(eq(folders.id, folderId))
    .limit(1)
  if (!folder) {
    throw new NotFoundError("Target folder was not found")
  }
  return { folderId: folder.id, category: folder.name }
}

export async function listDocumentsForUser(
  db: AppDatabase,
  userId: string,
  options?: {
    scope?: "all" | "owned" | "shared"
    folderId?: string | null
    query?: string
  }
): Promise<{
  documents: DocumentSummary[]
  folders: FolderSummary[]
  counts: WorkspaceCounts
  recentActivities: ActivityItem[]
}> {
  const [allUsers, allFolders, userShares, allDocs] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleTitle: users.roleTitle,
        avatarColor: users.avatarColor,
      })
      .from(users),
    db.select().from(folders).orderBy(asc(folders.createdAt)),
    db
      .select()
      .from(documentShares)
      .where(eq(documentShares.userId, userId)),
    db.select().from(documents).orderBy(desc(documents.updatedAt)),
  ])

  const userMap = new Map<string, UserSummary>(allUsers.map((u) => [u.id, u]))
  const folderMap = new Map(
    allFolders.map((f) => [f.id, { id: f.id, name: f.name, color: f.color }])
  )
  const shareRoleByDoc = new Map(
    userShares.map((s) => [s.documentId, s.role] as const)
  )

  const accessibleDocs: Array<{
    doc: typeof documents.$inferSelect
    accessRole: DocumentAccessRole
  }> = []

  for (const doc of allDocs) {
    const accessRole = resolveDocumentAccess({
      ownerId: doc.ownerId,
      userId,
      shareRole: shareRoleByDoc.get(doc.id) ?? null,
    })
    if (accessRole && canReadDocument(accessRole)) {
      accessibleDocs.push({ doc, accessRole })
    }
  }

  const counts: WorkspaceCounts = {
    all: accessibleDocs.length,
    owned: accessibleDocs.filter((d) => d.accessRole === "owner").length,
    shared: accessibleDocs.filter((d) => d.accessRole !== "owner").length,
    imported: accessibleDocs.filter((d) => Boolean(d.doc.sourceFileName)).length,
  }

  const folderCounts = new Map<string, number>()
  for (const { doc } of accessibleDocs) {
    if (doc.folderId) {
      folderCounts.set(doc.folderId, (folderCounts.get(doc.folderId) ?? 0) + 1)
    }
  }

  const folderSummaries: FolderSummary[] = allFolders.map((f) => ({
    id: f.id,
    name: f.name,
    color: f.color,
    createdBy: f.createdBy,
    documentCount: folderCounts.get(f.id) ?? 0,
    createdAt: f.createdAt,
  }))

  const accessibleIds = accessibleDocs.map((d) => d.doc.id)
  const sharesByDoc = new Map<string, UserSummary[]>()

  if (accessibleIds.length > 0) {
    const allDocShares = await db
      .select()
      .from(documentShares)
      .where(inArray(documentShares.documentId, accessibleIds))

    for (const share of allDocShares) {
      const collab = userMap.get(share.userId)
      if (!collab) continue
      const list = sharesByDoc.get(share.documentId) ?? []
      list.push(collab)
      sharesByDoc.set(share.documentId, list)
    }
  }

  const scope = options?.scope ?? "all"
  const folderFilter = options?.folderId
  const q = options?.query?.trim().toLowerCase() ?? ""

  const filtered = accessibleDocs.filter(({ doc, accessRole }) => {
    if (scope === "owned" && accessRole !== "owner") return false
    if (scope === "shared" && accessRole === "owner") return false
    if (folderFilter && doc.folderId !== folderFilter) return false
    if (q) {
      const owner = userMap.get(doc.ownerId)
      const folderName = doc.folderId ? folderMap.get(doc.folderId)?.name : ""
      const matches =
        doc.title.toLowerCase().includes(q) ||
        doc.contentText.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        (folderName?.toLowerCase().includes(q) ?? false) ||
        (owner?.name.toLowerCase().includes(q) ?? false)
      if (!matches) return false
    }
    return true
  })

  const docSummaries: DocumentSummary[] = filtered.map(({ doc, accessRole }) => {
    const owner = userMap.get(doc.ownerId) ?? {
      id: doc.ownerId,
      name: "Unknown",
      email: "",
      roleTitle: "Member",
      avatarColor: "#4f46e5",
    }
    const collaborators = sharesByDoc.get(doc.id) ?? []
    const folder = doc.folderId ? folderMap.get(doc.folderId) ?? null : null

    return {
      id: doc.id,
      title: doc.title,
      category: folder?.name ?? doc.category,
      folderId: doc.folderId,
      folder,
      status: doc.status as DocumentStatus,
      excerpt: buildExcerpt(doc.contentText),
      ownerId: doc.ownerId,
      owner,
      accessRole,
      collaborators,
      collaboratorCount: collaborators.length,
      sourceFileName: doc.sourceFileName,
      wordCount: doc.wordCount,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }
  })

  let recentActivities: ActivityItem[] = []
  if (accessibleIds.length > 0) {
    const docTitleMap = new Map(
      accessibleDocs.map((item) => [item.doc.id, item.doc.title])
    )
    const activityRows = await db
      .select()
      .from(documentActivities)
      .where(inArray(documentActivities.documentId, accessibleIds))
      .orderBy(desc(documentActivities.createdAt))
      .limit(8)

    recentActivities = activityRows.map((row) => ({
      id: row.id,
      documentId: row.documentId,
      documentTitle: docTitleMap.get(row.documentId) ?? "Untitled",
      actor: userMap.get(row.actorId) ?? {
        id: row.actorId,
        name: "Team Member",
        email: "",
        roleTitle: "Member",
        avatarColor: "#4f46e5",
      },
      action: row.action,
      detail: row.detail,
      createdAt: row.createdAt,
    }))
  }

  return {
    documents: docSummaries,
    folders: folderSummaries,
    counts,
    recentActivities,
  }
}

export async function getDocumentForUser(
  db: AppDatabase,
  documentId: string,
  userId: string
): Promise<DocumentDetail> {
  const { doc, accessRole } = await getAccessContext(db, documentId, userId)
  if (!canReadDocument(accessRole) || !accessRole) {
    throw new ForbiddenError("You do not have access to this document")
  }

  const [allUsers, folderRow] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleTitle: users.roleTitle,
        avatarColor: users.avatarColor,
      })
      .from(users),
    doc.folderId
      ? db
          .select()
          .from(folders)
          .where(eq(folders.id, doc.folderId))
          .limit(1)
      : Promise.resolve([]),
  ])

  const userMap = new Map<string, UserSummary>(allUsers.map((u) => [u.id, u]))
  const folder = folderRow[0]
    ? { id: folderRow[0].id, name: folderRow[0].name, color: folderRow[0].color }
    : null

  const shareRows = await db
    .select()
    .from(documentShares)
    .where(eq(documentShares.documentId, documentId))

  const shares: Collaborator[] = shareRows
    .map((row) => {
      const user = userMap.get(row.userId)
      if (!user) return null
      return {
        user,
        role: row.role,
        sharedAt: row.createdAt,
      }
    })
    .filter((item): item is Collaborator => item !== null)

  const activityRows = await db
    .select()
    .from(documentActivities)
    .where(eq(documentActivities.documentId, documentId))
    .orderBy(desc(documentActivities.createdAt))
    .limit(12)

  const activities: ActivityItem[] = activityRows.map((row) => ({
    id: row.id,
    documentId: doc.id,
    documentTitle: doc.title,
    actor: userMap.get(row.actorId) ?? {
      id: row.actorId,
      name: "Team Member",
      email: "",
      roleTitle: "Member",
      avatarColor: "#4f46e5",
    },
    action: row.action,
    detail: row.detail,
    createdAt: row.createdAt,
  }))

  let parsedJson: Record<string, unknown> = { type: "doc", content: [] }
  try {
    parsedJson = JSON.parse(doc.contentJson) as Record<string, unknown>
  } catch {
    parsedJson = { type: "doc", content: [] }
  }

  const owner = userMap.get(doc.ownerId) ?? {
    id: doc.ownerId,
    name: "Owner",
    email: "",
    roleTitle: "Member",
    avatarColor: "#4f46e5",
  }

  return {
    id: doc.id,
    title: doc.title,
    category: folder?.name ?? doc.category,
    folderId: doc.folderId,
    folder,
    status: doc.status as DocumentStatus,
    excerpt: buildExcerpt(doc.contentText),
    ownerId: doc.ownerId,
    owner,
    accessRole,
    collaborators: shares.map((s) => s.user),
    collaboratorCount: shares.length,
    sourceFileName: doc.sourceFileName,
    wordCount: doc.wordCount,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    contentJson: parsedJson,
    contentHtml: doc.contentHtml,
    shares,
    activities,
  }
}

export async function createDocument(
  db: AppDatabase,
  userId: string,
  input: CreateDocumentInput & { sourceFileName?: string | null }
): Promise<DocumentDetail> {
  const now = Date.now()
  const docId = `doc_${crypto.randomUUID().slice(0, 10)}`

  let resolvedFolder = await resolveTargetFolder(
    db,
    input.folderId,
    input.category
  )
  if (!resolvedFolder && input.category) {
    const allFolders = await listFoldersForUser(db, userId)
    const matched = allFolders.find(
      (f) => f.name.toLowerCase() === input.category!.toLowerCase()
    )
    if (matched) {
      resolvedFolder = { folderId: matched.id, category: matched.name }
    }
  }

  const safeHtml =
    sanitizeDocumentHtml(input.contentHtml ?? "<p></p>") || "<p></p>"

  const defaultJson = input.contentJson ?? {
    type: "doc",
    content: [{ type: "paragraph" }],
  }

  const plainFromJson = extractPlainTextFromTipTap(defaultJson)
  const plainText = plainFromJson || htmlToPlainText(safeHtml)
  const wordCount = plainText ? plainText.split(/\s+/).length : 0

  await db.insert(documents).values({
    id: docId,
    title: input.title.trim(),
    category: resolvedFolder?.category ?? input.category ?? "Product",
    folderId: resolvedFolder?.folderId ?? null,
    status: input.status ?? "Draft",
    contentJson: JSON.stringify(defaultJson),
    contentHtml: safeHtml,
    contentText: plainText,
    ownerId: userId,
    sourceFileName: input.sourceFileName ?? null,
    wordCount,
    createdAt: now,
    updatedAt: now,
  })

  await logActivity(db, {
    documentId: docId,
    actorId: userId,
    action: input.sourceFileName ? "imported" : "created",
    detail: input.sourceFileName
      ? `Imported from ${input.sourceFileName}`
      : `Created "${input.title.trim()}"`,
  })

  return getDocumentForUser(db, docId, userId)
}

export async function updateDocument(
  db: AppDatabase,
  documentId: string,
  userId: string,
  patch: UpdateDocumentInput
): Promise<DocumentDetail> {
  const { doc, accessRole } = await getAccessContext(db, documentId, userId)

  if (!canReadDocument(accessRole)) {
    throw new ForbiddenError("You do not have access to this document")
  }

  const isRenaming = patch.title !== undefined && patch.title.trim() !== doc.title
  const isMovingFolder =
    patch.folderId !== undefined && patch.folderId !== doc.folderId
  const isEditingMeta =
    patch.category !== undefined ||
    patch.status !== undefined ||
    isMovingFolder
  const isEditingBody =
    patch.contentJson !== undefined || patch.contentHtml !== undefined

  if ((isRenaming || isEditingMeta) && !canRenameDocument(accessRole)) {
    throw new ForbiddenError(
      "Only the document owner can rename, move folders, or change document status"
    )
  }

  if (isEditingBody && !canEditDocumentContent(accessRole)) {
    throw new ForbiddenError(
      "Viewers cannot edit document content. Request Editor access from the owner."
    )
  }

  const resolvedFolder = await resolveTargetFolder(
    db,
    patch.folderId,
    patch.category ?? "Unfiled"
  )

  const nextHtml =
    patch.contentHtml !== undefined
      ? sanitizeDocumentHtml(patch.contentHtml) || "<p></p>"
      : doc.contentHtml

  const nextJsonStr =
    patch.contentJson !== undefined
      ? JSON.stringify(patch.contentJson)
      : doc.contentJson

  const plainText = isEditingBody
    ? extractPlainTextFromTipTap(patch.contentJson) || htmlToPlainText(nextHtml)
    : doc.contentText

  const wordCount = plainText ? plainText.split(/\s+/).length : 0
  const nextTitle = patch.title !== undefined ? patch.title.trim() : doc.title
  const nextFolderId =
    resolvedFolder !== undefined ? resolvedFolder.folderId : doc.folderId
  const nextCategory =
    resolvedFolder !== undefined
      ? resolvedFolder.category
      : patch.category ?? doc.category
  const now = Date.now()

  await db
    .update(documents)
    .set({
      title: nextTitle,
      category: nextCategory,
      folderId: nextFolderId,
      status: patch.status ?? doc.status,
      contentJson: nextJsonStr,
      contentHtml: nextHtml,
      contentText: plainText,
      wordCount,
      updatedAt: now,
    })
    .where(eq(documents.id, documentId))

  if (isRenaming) {
    await logActivity(db, {
      documentId,
      actorId: userId,
      action: "renamed",
      detail: `Renamed document to "${nextTitle}"`,
    })
  } else if (isMovingFolder) {
    await logActivity(db, {
      documentId,
      actorId: userId,
      action: "moved",
      detail:
        nextFolderId === null
          ? "Removed from folder"
          : `Moved to ${nextCategory} folder`,
    })
  } else if (isEditingBody) {
    const [latest] = await db
      .select()
      .from(documentActivities)
      .where(eq(documentActivities.documentId, documentId))
      .orderBy(desc(documentActivities.createdAt))
      .limit(1)

    const shouldCollapseEditLog =
      latest &&
      latest.actorId === userId &&
      latest.action === "edited" &&
      now - latest.createdAt < 5 * 60 * 1000

    if (!shouldCollapseEditLog) {
      await logActivity(db, {
        documentId,
        actorId: userId,
        action: "edited",
        detail: "Edited document content",
      })
    }
  }

  return getDocumentForUser(db, documentId, userId)
}

export async function deleteDocument(
  db: AppDatabase,
  documentId: string,
  userId: string
): Promise<void> {
  const { accessRole } = await getAccessContext(db, documentId, userId)
  if (!canDeleteDocument(accessRole)) {
    throw new ForbiddenError("Only the document owner can delete this document")
  }
  await db.delete(documents).where(eq(documents.id, documentId))
}

export async function upsertDocumentShare(
  db: AppDatabase,
  documentId: string,
  ownerId: string,
  input: UpsertShareInput
): Promise<DocumentDetail> {
  const { doc, accessRole } = await getAccessContext(db, documentId, ownerId)
  if (!canManageDocumentShares(accessRole)) {
    throw new ForbiddenError("Only the document owner can manage sharing")
  }

  const [targetUser] = await db
    .select()
    .from(users)
    .where(
      input.targetUserId
        ? eq(users.id, input.targetUserId)
        : eq(users.email, input.targetEmail!.toLowerCase())
    )
    .limit(1)

  if (!targetUser) {
    throw new NotFoundError(
      "Collaborator account not found. Ask them to sign in first or pick an existing member."
    )
  }

  if (targetUser.id === doc.ownerId) {
    throw new ValidationError("The document owner already has full access")
  }

  const [existing] = await db
    .select()
    .from(documentShares)
    .where(
      and(
        eq(documentShares.documentId, documentId),
        eq(documentShares.userId, targetUser.id)
      )
    )
    .limit(1)

  const now = Date.now()
  if (existing) {
    await db
      .update(documentShares)
      .set({ role: input.role })
      .where(eq(documentShares.id, existing.id))
  } else {
    await db.insert(documentShares).values({
      id: `share_${crypto.randomUUID().slice(0, 10)}`,
      documentId,
      userId: targetUser.id,
      role: input.role,
      createdAt: now,
    })
  }

  const roleLabel = input.role === "editor" ? "Editor" : "Viewer"
  await logActivity(db, {
    documentId,
    actorId: ownerId,
    action: "shared",
    detail: `Granted ${roleLabel} access to ${targetUser.name}`,
  })

  return getDocumentForUser(db, documentId, ownerId)
}

export async function revokeDocumentShare(
  db: AppDatabase,
  documentId: string,
  ownerId: string,
  targetUserId: string
): Promise<DocumentDetail> {
  const { accessRole } = await getAccessContext(db, documentId, ownerId)
  if (!canManageDocumentShares(accessRole)) {
    throw new ForbiddenError("Only the document owner can revoke sharing")
  }

  const [targetUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, targetUserId))
    .limit(1)

  await db
    .delete(documentShares)
    .where(
      and(
        eq(documentShares.documentId, documentId),
        eq(documentShares.userId, targetUserId)
      )
    )

  await logActivity(db, {
    documentId,
    actorId: ownerId,
    action: "revoked",
    detail: `Removed access for ${targetUser?.name ?? "collaborator"}`,
  })

  return getDocumentForUser(db, documentId, ownerId)
}
