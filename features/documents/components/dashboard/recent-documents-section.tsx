"use client"

import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons"

import { CategoryBadge, RoleBadge } from "@/components/shared/role-badge"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Card, CardContent } from "@/components/ui/card"
import { formatRelativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { DocumentSummary } from "@/types"

interface RecentDocumentsSectionProps {
  documents: DocumentSummary[]
  currentUserId: string
  deletingId: string | null
}

export function RecentDocumentsSection({
  documents,
  currentUserId,
  deletingId,
}: RecentDocumentsSectionProps) {
  if (documents.length === 0) return null

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-base font-semibold">
          Recent Documents
        </h2>
        <span className="text-xs text-muted-foreground">
          Jump right back in
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {documents.map((doc, idx) => (
          <Link
            key={doc.id}
            href={`/documents/${doc.id}`}
            style={{ animationDelay: `${idx * 45}ms` }}
            className="animate-fade-up group block focus-visible:outline-none"
          >
            <Card
              className={cn(
                "h-full rounded-3xl transition-all duration-200 ease-out group-focus-visible:ring-2 group-focus-visible:ring-ring hover:border-primary/40 hover:shadow-md active:scale-[0.99]",
                deletingId === doc.id &&
                  "pointer-events-none scale-95 opacity-0"
              )}
            >
              <CardContent className="space-y-3 p-4">
                <div className="relative h-28 overflow-hidden rounded-2xl border bg-muted/35 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge
                      category={doc.category}
                      color={doc.folder?.color}
                    />
                    <RoleBadge
                      role={doc.accessRole}
                      isShared={doc.accessRole !== "owner"}
                    />
                  </div>
                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {doc.excerpt}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 font-heading text-sm font-semibold transition-colors group-hover:text-primary">
                      {doc.title}
                    </h3>
                    <HugeiconsIcon
                      icon={ArrowUpRight01Icon}
                      strokeWidth={2}
                      className="size-4 shrink-0 text-muted-foreground opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <UserAvatar
                        user={doc.owner}
                        size="sm"
                        className="size-5"
                      />
                      <span className="truncate">
                        {doc.ownerId === currentUserId ? "You" : doc.owner.name}
                      </span>
                    </span>
                    <span className="shrink-0">
                      {formatRelativeTime(doc.updatedAt)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  )
}
