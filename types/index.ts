export type DocumentAccessRole = "owner" | "editor" | "viewer"
export type ShareableRole = "editor" | "viewer"
export type DocumentCategory = string
export type DocumentStatus = "Draft" | "In Progress" | "Review" | "Complete"

export interface UserSummary {
  id: string
  name: string
  email: string
  roleTitle: string
  avatarColor: string
}

export interface FolderSummary {
  id: string
  name: string
  color: string
  createdBy: string
  documentCount: number
  createdAt: number
}

export interface Collaborator {
  user: UserSummary
  role: ShareableRole
  sharedAt: number
}

export interface DocumentSummary {
  id: string
  title: string
  category: DocumentCategory
  folderId: string | null
  folder: { id: string; name: string; color: string } | null
  status: DocumentStatus
  excerpt: string
  ownerId: string
  owner: UserSummary
  accessRole: DocumentAccessRole
  collaborators: UserSummary[]
  collaboratorCount: number
  sourceFileName: string | null
  wordCount: number
  createdAt: number
  updatedAt: number
}

export interface DocumentDetail extends DocumentSummary {
  contentJson: Record<string, unknown>
  contentHtml: string
  shares: Collaborator[]
  activities: ActivityItem[]
}

export interface ActivityItem {
  id: string
  documentId: string
  documentTitle: string
  actor: UserSummary
  action: "created" | "edited" | "renamed" | "imported" | "shared" | "revoked" | "moved"
  detail: string
  createdAt: number
}

export interface WorkspaceCounts {
  all: number
  owned: number
  shared: number
  imported: number
}

export interface ApiErrorPayload {
  code: string
  message: string
  details?: unknown
}
