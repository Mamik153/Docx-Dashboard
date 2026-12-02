"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { UserGroupIcon } from "@hugeicons/core-free-icons"

import { UserAvatar } from "@/components/shared/user-avatar"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import type { UserSummary } from "@/types"

interface SidebarCollaboratorsGroupProps {
  workspaceUsers: UserSummary[]
  currentUserId: string
  onQuickSwitch: (user: UserSummary) => void
}

export function SidebarCollaboratorsGroup({
  workspaceUsers,
  currentUserId,
  onQuickSwitch,
}: SidebarCollaboratorsGroupProps) {
  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel className="flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <HugeiconsIcon
            icon={UserGroupIcon}
            strokeWidth={2}
            className="size-3.5"
          />
          Active Collaborators
        </span>
        <span className="text-[11px] font-normal text-muted-foreground">
          {workspaceUsers.length}
        </span>
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {workspaceUsers.map((user) => {
            const isMe = user.id === currentUserId
            return (
              <SidebarMenuItem key={user.id}>
                <SidebarMenuButton
                  isActive={isMe}
                  onClick={() => onQuickSwitch(user)}
                  title={
                    isMe
                      ? "Current active account"
                      : `Click to switch to ${user.name}`
                  }
                  className="transition-all duration-150 active:scale-[0.98]"
                >
                  <UserAvatar user={user} size="sm" online />
                  <span className="truncate text-xs">
                    {user.name}
                    {isMe ? " (You)" : ""}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
