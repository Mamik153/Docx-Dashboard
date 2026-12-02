"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { apiFetch } from "@/lib/api-client"
import type { UserSummary } from "@/types"

interface LoginViewProps {
  users: UserSummary[]
  nextPath?: string
}

export function LoginView({ users, nextPath = "/documents" }: LoginViewProps) {
  const router = useRouter()
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function loginAs(userId: string) {
    setLoadingId(userId)
    try {
      const res = await apiFetch<{ user: UserSummary }>("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      })
      toast.success(`Welcome back, ${res.user.name}`)
      router.push(nextPath)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed")
      setLoadingId(null)
    }
  }

  async function handleCustomLogin(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitting(true)
    try {
      const res = await apiFetch<{ user: UserSummary }>("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim() || undefined,
        }),
      })
      toast.success(`Signed in as ${res.user.name}`)
      router.push(nextPath)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign in")
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-svh bg-muted/40 p-4 sm:p-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/" />}
            nativeButton={false}
            className="gap-1.5"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
            <span>Back to overview</span>
          </Button>
          <Badge variant="secondary" className="gap-1.5">
            <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} />
            <span>Instant Demo Access</span>
          </Badge>
        </div>

        <Card className="animate-fade-up rounded-3xl shadow-sm">
          <CardHeader className="space-y-2 pb-2">
            <CardTitle className="font-heading text-2xl font-bold tracking-tight">
              Sign in to Ajaia Docs
            </CardTitle>
            <CardDescription>
              Pick any seeded teammate below to explore owned vs. shared
              documents, or sign in with a custom email.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-2">
            <div className="grid gap-3 sm:grid-cols-3">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => loginAs(u.id)}
                  disabled={loadingId !== null || submitting}
                  className="group flex flex-col items-start gap-3 rounded-2xl border bg-card p-4 text-start transition-all duration-200 hover:border-primary/40 hover:bg-accent/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <div className="flex w-full items-center justify-between">
                    <UserAvatar user={u} size="lg" online />
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      strokeWidth={2}
                      className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-medium text-sm">{u.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {u.roleTitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground/80">
                      {u.email}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="relative flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">
                or join with another email
              </span>
              <Separator className="flex-1" />
            </div>

            <form
              onSubmit={handleCustomLogin}
              className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Work email</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="jamie@ajaia.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-name">Display name (if new)</Label>
                <Input
                  id="login-name"
                  type="text"
                  placeholder="Jamie Lin"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting || loadingId !== null}>
                {submitting ? "Signing in..." : "Continue"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
