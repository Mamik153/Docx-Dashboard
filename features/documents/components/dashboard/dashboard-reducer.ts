import type {
  ActivityItem,
  DocumentDetail,
  DocumentSummary,
  FolderSummary,
  WorkspaceCounts,
} from "@/types"

export interface DashboardState {
  documents: DocumentSummary[]
  folders: FolderSummary[]
  counts: WorkspaceCounts
  activities: ActivityItem[]
  importOpen: boolean
  createFolderOpen: boolean
  creatingDoc: boolean
  deletingId: string | null
  renameTarget: DocumentSummary | null
  moveTarget: DocumentSummary | null
  deleteTarget: DocumentSummary | null
  shareDetail: DocumentDetail | null
}

export type DashboardAction =
  | {
      type: "SYNC_WORKSPACE"
      payload: {
        documents: DocumentSummary[]
        folders: FolderSummary[]
        counts: WorkspaceCounts
        activities: ActivityItem[]
      }
    }
  | { type: "SET_IMPORT_OPEN"; open: boolean }
  | { type: "SET_CREATE_FOLDER_OPEN"; open: boolean }
  | { type: "SET_CREATING_DOC"; creating: boolean }
  | { type: "SET_RENAME_TARGET"; target: DocumentSummary | null }
  | { type: "SET_MOVE_TARGET"; target: DocumentSummary | null }
  | { type: "SET_DELETE_TARGET"; target: DocumentSummary | null }
  | { type: "START_DELETE"; documentId: string }
  | { type: "FINISH_DELETE" }
  | { type: "SET_SHARE_DETAIL"; detail: DocumentDetail | null }

export function createInitialDashboardState(initial: {
  documents: DocumentSummary[]
  folders: FolderSummary[]
  counts: WorkspaceCounts
  activities: ActivityItem[]
}): DashboardState {
  return {
    documents: initial.documents,
    folders: initial.folders,
    counts: initial.counts,
    activities: initial.activities,
    importOpen: false,
    createFolderOpen: false,
    creatingDoc: false,
    deletingId: null,
    renameTarget: null,
    moveTarget: null,
    deleteTarget: null,
    shareDetail: null,
  }
}

export function dashboardReducer(
  state: DashboardState,
  action: DashboardAction
): DashboardState {
  switch (action.type) {
    case "SYNC_WORKSPACE":
      return { ...state, ...action.payload }
    case "SET_IMPORT_OPEN":
      return { ...state, importOpen: action.open }
    case "SET_CREATE_FOLDER_OPEN":
      return { ...state, createFolderOpen: action.open }
    case "SET_CREATING_DOC":
      return { ...state, creatingDoc: action.creating }
    case "SET_RENAME_TARGET":
      return { ...state, renameTarget: action.target }
    case "SET_MOVE_TARGET":
      return { ...state, moveTarget: action.target }
    case "SET_DELETE_TARGET":
      return { ...state, deleteTarget: action.target }
    case "START_DELETE":
      return { ...state, deleteTarget: null, deletingId: action.documentId }
    case "FINISH_DELETE":
      return { ...state, deletingId: null }
    case "SET_SHARE_DETAIL":
      return { ...state, shareDetail: action.detail }
  }
}
