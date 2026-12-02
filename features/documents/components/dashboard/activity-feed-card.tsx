"use client"

import Link from "next/link"

import { UserAvatar } from "@/components/shared/user-avatar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatRelativeTime } from "@/lib/format"
import type { ActivityItem } from "@/types"

interface ActivityFeedCardProps {
  activities: ActivityItem[]
}

export function ActivityFeedCard({ activities }: ActivityFeedCardProps) {
  return (
    <Card
      className="animate-fade-up rounded-3xl shadow-xs"
      style={{ animationDelay: "160ms" }}
    >
      <CardHeader className="pb-3">
        <CardTitle className="font-heading text-base font-semibold">
          Activity Feed
        </CardTitle>
        <CardDescription>Recent edits, imports &amp; shares</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {activities.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Activity will appear here as your team edits and shares documents.
          </p>
        ) : (
          activities.slice(0, 5).map((item) => (
            <Link
              key={item.id}
              href={`/documents/${item.documentId}`}
              className="flex items-start gap-2.5 rounded-2xl p-2 transition-all duration-150 hover:translate-x-0.5 hover:bg-muted/60"
            >
              <UserAvatar
                user={item.actor}
                size="sm"
                online
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs leading-snug">
                  <span className="font-medium">{item.actor.name}</span>{" "}
                  <span className="text-muted-foreground">
                    {item.detail.toLowerCase()}
                  </span>{" "}
                  in <span className="font-medium">{item.documentTitle}</span>
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </div>
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  )
}
