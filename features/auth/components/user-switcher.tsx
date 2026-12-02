"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckIcon,
  Logout01Icon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { apiFetch } from "@/lib/api-client"
import type { UserSummary } from "@/types"

interface UserSwitcherProps {
  currentUser: UserSummary
  users: UserSummary[]
  compact?: boolean
}

export function UserSwitcher({
  currentUser,
  users,
  compact = false,
}: UserSwitcherProps) {
  const router = useRouter()
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function handleSwitchUser(userId: string) {
    if (userId === currentUser.id || pendingId) return
    setPendingId(userId)
    try {
      const res = await apiFetch<{ user: UserSummary }>("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      })
      toast.success(`Switched to ${res.user.name}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to switch account")
    } finally {
      setPendingId(null)
    }
  }

  async function handleLogout() {
    try {
      await apiFetch("/api/v1/auth/logout", { method: "POST" })
      router.push("/login")
      router.refresh()
    } catch {
      toast.error("Could not sign out")
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-auto gap-2.5 rounded-2xl px-2 py-1.5"
            aria-label="Switch user account"
          />
        }
      >
        <UserAvatar user={currentUser} size="sm" online />
        {!compact && (
          <div className="hidden flex-col items-start text-start sm:flex">
            <span className="text-xs font-medium leading-none">
              {currentUser.name}
            </span>
            <span className="mt-0.5 text-[11px] text-muted-foreground leading-none">
              {currentUser.roleTitle}
            </span>
          </div>
        )}
        <HugeiconsIcon
          icon={UnfoldMoreIcon}
          strokeWidth={2}
          className="size-3.5 text-muted-foreground"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch Account (Demo Sharing)</DropdownMenuLabel>
          {users.map((u) => {
            const isActive = u.id === currentUser.id
            return (
              <DropdownMenuItem
                key={u.id}
                onClick={() => handleSwitchUser(u.id)}
                disabled={pendingId !== null}
                className="justify-between"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar user={u} size="sm" online={isActive} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{u.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {u.roleTitle} · {u.email}
                    </div>
                  </div>
                </div>
                {isActive && (
                  <HugeiconsIcon
                    icon={CheckIcon}
                    strokeWidth={2}
                    className="size-4 text-primary shrink-0"
                  />
                )}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleLogout}>
          <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
