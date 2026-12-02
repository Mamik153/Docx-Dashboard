"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  File01Icon,
  FileImportIcon,
} from "@hugeicons/core-free-icons"

import { RoleBadge } from "@/components/shared/role-badge"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useWorkspaceStore } from "@/stores/workspace-store"
import type { DocumentSummary } from "@/types"

interface CommandSearchProps {
  documents: DocumentSummary[]
  onCreateDocument?: () => void
  onOpenImport?: () => void
}

export function CommandSearch({
  documents,
  onCreateDocument,
  onOpenImport,
}: CommandSearchProps) {
  const router = useRouter()
  const { commandOpen, setCommandOpen } = useWorkspaceStore()

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "k" || e.key.toLowerCase() === "f")) {
        // Keep browser find working inside active text editor if user hits Cmd+F inside ProseMirror
        const target = e.target as HTMLElement | null
        if (e.key.toLowerCase() === "f" && target?.closest(".ProseMirror")) {
          return
        }
        e.preventDefault()
        setCommandOpen(!commandOpen)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [commandOpen, setCommandOpen])

  return (
    <CommandDialog
      open={commandOpen}
      onOpenChange={setCommandOpen}
      title="Search documents"
      description="Jump to a document or run a quick action"
    >
      <Command>
        <CommandInput placeholder="Search documents by title, owner, or folder..." />
        <CommandList>
          <CommandEmpty>No matching documents found.</CommandEmpty>
          <CommandGroup heading="Documents">
            {documents.map((doc) => (
              <CommandItem
                key={doc.id}
                value={`${doc.title} ${doc.owner.name} ${doc.category}`}
                onSelect={() => {
                  setCommandOpen(false)
                  router.push(`/documents/${doc.id}`)
                }}
              >
                <HugeiconsIcon icon={File01Icon} strokeWidth={2} />
                <span className="flex-1 truncate">{doc.title}</span>
                <RoleBadge
                  role={doc.accessRole}
                  isShared={doc.accessRole !== "owner"}
                />
              </CommandItem>
            ))}
          </CommandGroup>
          {(onCreateDocument || onOpenImport) && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Actions">
                {onCreateDocument && (
                  <CommandItem
                    onSelect={() => {
                      setCommandOpen(false)
                      onCreateDocument()
                    }}
                  >
                    <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
                    <span>Create blank document</span>
                  </CommandItem>
                )}
                {onOpenImport && (
                  <CommandItem
                    onSelect={() => {
                      setCommandOpen(false)
                      onOpenImport()
                    }}
                  >
                    <HugeiconsIcon icon={FileImportIcon} strokeWidth={2} />
                    <span>Import .txt, .md, or .docx file</span>
                  </CommandItem>
                )}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
