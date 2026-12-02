import type { DocumentAccessRole } from "@/types"

export function resolveDocumentAccess(params: {
  ownerId: string
  userId: string
  shareRole?: "viewer" | "editor" | null
}): DocumentAccessRole | null {
  if (params.ownerId === params.userId) {
    return "owner"
  }
  if (params.shareRole === "editor" || params.shareRole === "viewer") {
    return params.shareRole
  }
  return null
}

export function canReadDocument(role: DocumentAccessRole | null): boolean {
  return role === "owner" || role === "editor" || role === "viewer"
}

export function canEditDocumentContent(
  role: DocumentAccessRole | null
): boolean {
  return role === "owner" || role === "editor"
}

export function canRenameDocument(role: DocumentAccessRole | null): boolean {
  return role === "owner"
}

export function canDeleteDocument(role: DocumentAccessRole | null): boolean {
  return role === "owner"
}

export function canManageDocumentShares(
  role: DocumentAccessRole | null
): boolean {
  return role === "owner"
}
