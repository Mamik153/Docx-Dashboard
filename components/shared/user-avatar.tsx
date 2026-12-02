"use client"

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
} from "@/components/ui/avatar"
import { getInitials } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { UserSummary } from "@/types"

interface UserAvatarProps {
  user: Pick<UserSummary, "name" | "avatarColor">
  size?: "sm" | "default" | "lg"
  online?: boolean
  className?: string
}

export function UserAvatar({
  user,
  size = "default",
  online = false,
  className,
}: UserAvatarProps) {
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback
        style={{ backgroundColor: user.avatarColor }}
        className="font-medium text-white"
      >
        {getInitials(user.name)}
      </AvatarFallback>
      {online && (
        <AvatarBadge className={cn("bg-emerald-500 ring-background")} />
      )}
    </Avatar>
  )
}
