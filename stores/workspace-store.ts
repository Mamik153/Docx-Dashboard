import { create } from "zustand"

export type WorkspaceScope = "all" | "owned" | "shared"
export type SaveStatus = "saved" | "saving" | "unsaved" | "error"
export type SidebarSectionKey = "library" | "folders" | "collaborators"

interface WorkspaceUiState {
  scope: WorkspaceScope
  selectedFolderId: string | null
  searchQuery: string
  commandOpen: boolean
  inspectorOpen: boolean
  saveStatus: SaveStatus
  collapsedSections: Record<SidebarSectionKey, boolean>
  setScope: (scope: WorkspaceScope) => void
  setSelectedFolderId: (folderId: string | null) => void
  setSearchQuery: (query: string) => void
  setCommandOpen: (open: boolean) => void
  setInspectorOpen: (open: boolean) => void
  setSaveStatus: (status: SaveStatus) => void
  toggleSidebarSection: (section: SidebarSectionKey) => void
}

export const useWorkspaceStore = create<WorkspaceUiState>((set) => ({
  scope: "all",
  selectedFolderId: null,
  searchQuery: "",
  commandOpen: false,
  inspectorOpen: true,
  saveStatus: "saved",
  collapsedSections: {
    library: false,
    folders: false,
    collaborators: false,
  },
  setScope: (scope) => set({ scope }),
  setSelectedFolderId: (selectedFolderId) => set({ selectedFolderId }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  toggleSidebarSection: (section) =>
    set((state) => ({
      collapsedSections: {
        ...state.collapsedSections,
        [section]: !state.collapsedSections[section],
      },
    })),
}))
