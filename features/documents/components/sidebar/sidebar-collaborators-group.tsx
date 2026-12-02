"use client"

import { HugeiconsIcon } from "@hugeicons/react"
import { UserGroupIcon } from "@hugeicons/core-free-icons"

import { UserAvatar } from "@/components/shared/user-avatar"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import type { UserSummary } from "@/types"
import { CollapsibleSidebarSection } from "./collapsible-sidebar-section"

interface SidebarCollaboratorsGroupProps {
  workspaceUsers: UserSummary[]
  currentUserId: string
  collapsed: boolean
  onToggleCollapse: () => void
  onQuickSwitch: (user: UserSummary) => void
}

export function SidebarCollaboratorsGroup({
  workspaceUsers,
  currentUserId,
  collapsed,
  onToggleCollapse,
  onQuickSwitch,
}: SidebarCollaboratorsGroupProps) {
  return (
    <CollapsibleSidebarSection
      id="collaborators"
      title="Active Collaborators"
      icon={
        <HugeiconsIcon
          icon={UserGroupIcon}
          strokeWidth={2}
          className="size-3.5 shrink-0"
        />
      }
      count={workspaceUsers.length}
      countTitle={`${workspaceUsers.length} workspace members`}
      itemCount={workspaceUsers.length}
      visibleThreshold={4}
      maxHeightClass="max-h-40"
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      hideWhenIconCollapsed
    >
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
    </CollapsibleSidebarSection>
  )
}
