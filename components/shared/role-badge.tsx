"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type {
  DocumentAccessRole,
  DocumentCategory,
  DocumentStatus,
} from "@/types"

export function RoleBadge({
  role,
  isShared = false,
}: {
  role: DocumentAccessRole
  isShared?: boolean
}) {
  if (role === "owner") {
    return (
      <Badge
        variant="secondary"
        className="bg-primary/10 text-primary border-primary/15"
      >
        Owner
      </Badge>
    )
  }

  if (role === "editor") {
    return (
      <Badge
        variant="secondary"
        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
      >
        {isShared ? "Shared · Editor" : "Editor"}
      </Badge>
    )
  }

  return (
    <Badge
      variant="secondary"
      className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20"
    >
      {isShared ? "Shared · Viewer" : "Viewer"}
    </Badge>
  )
}

const CATEGORY_STYLES: Record<string, string> = {
  Product: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  Engineering: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Design: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Operations: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
}

export function CategoryBadge({
  category,
  color,
}: {
  category: DocumentCategory
  color?: string
}) {
  const presetClass = CATEGORY_STYLES[category]
  return (
    <Badge
      variant="secondary"
      className={cn(
        "gap-1.5 font-medium transition-colors duration-150",
        presetClass ?? "bg-muted text-foreground"
      )}
    >
      {color && (
        <span
          className="size-1.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
      )}
      <span>{category}</span>
    </Badge>
  )
}

const STATUS_STYLES: Record<DocumentStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  "In Progress": "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Review: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Complete: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
}

export function StatusBadge({ status }: { status: DocumentStatus }) {
  return (
    <Badge
      variant="secondary"
      className={cn("font-medium", STATUS_STYLES[status])}
    >
      {status}
    </Badge>
  )
}
