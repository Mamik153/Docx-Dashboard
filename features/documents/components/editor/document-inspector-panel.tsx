"use client"

import { RoleBadge } from "@/components/shared/role-badge"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { formatRelativeTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { DocumentDetail } from "@/types"

interface DocumentInspectorPanelProps {
  doc: DocumentDetail
  isOwner: boolean
  open: boolean
  onOpenShare: () => void
}

export function DocumentInspectorPanel({
  doc,
  isOwner,
  open,
  onOpenShare,
}: DocumentInspectorPanelProps) {
  return (
    <aside
      aria-hidden={!open}
      className={cn(
        "shrink-0 overflow-hidden p-1 transition-[width,margin,opacity,transform,max-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        open
          ? "mt-6 max-h-[900px] w-full translate-x-0 opacity-100 md:ms-6 md:mt-0 md:w-[295px] lg:w-[320px]"
          : "pointer-events-none mt-0 max-h-0 w-full translate-x-6 opacity-0 md:ms-0 md:w-0 rtl:-translate-x-6"
      )}
    >
      <Card className="w-full rounded-3xl shadow-xs md:w-[290px] lg:w-[310px]">
        <CardHeader className="pb-3">
          <CardTitle className="font-heading text-base font-semibold">
            Collaborators &amp; Activity
          </CardTitle>
          <CardDescription>Access permissions and recent edits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                People with access ({doc.shares.length + 1})
              </span>
              {isOwner && (
                <Button
                  variant="link"
                  size="xs"
                  onClick={onOpenShare}
                  className="h-auto p-0 text-xs"
                >
                  Manage
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted/40 p-2">
              <div className="flex min-w-0 items-center gap-2">
                <UserAvatar user={doc.owner} size="sm" online />
                <span className="truncate text-xs font-medium">
                  {doc.owner.name}
                </span>
              </div>
              <RoleBadge role="owner" />
            </div>

            {doc.shares.map((share) => (
              <div
                key={share.user.id}
                className="flex items-center justify-between gap-2 rounded-2xl border p-2 transition-colors hover:bg-muted/30"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <UserAvatar user={share.user} size="sm" />
                  <span className="truncate text-xs font-medium">
                    {share.user.name}
                  </span>
                </div>
                <RoleBadge role={share.role} />
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              Document Activity
            </span>
            <ScrollArea className="h-64 pe-2">
              <div className="space-y-3">
                {doc.activities.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-2.5 text-xs"
                  >
                    <UserAvatar
                      user={item.actor}
                      size="sm"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-medium">{item.actor.name}</div>
                      <div className="text-muted-foreground">{item.detail}</div>
                      <div className="text-[11px] text-muted-foreground/80">
                        {formatRelativeTime(item.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>
    </aside>
  )
}
