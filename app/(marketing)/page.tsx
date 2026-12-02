import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight01Icon,
  File01Icon,
  FileImportIcon,
  Share08Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getOptionalSessionUser } from "@/features/auth/server"

export const dynamic = "force-dynamic"

export default async function MarketingPage() {
  const user = await getOptionalSessionUser()

  return (
    <div className="min-h-svh bg-muted/35 flex flex-col">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HugeiconsIcon
                icon={SparklesIcon}
                strokeWidth={2}
                className="size-4"
              />
            </div>
            <span className="font-heading text-lg font-bold tracking-tight">
              Ajaia Docs
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {user ? (
              <Button
                render={<Link href="/documents" />}
                nativeButton={false}
                size="sm"
              >
                <span>Open Workspace</span>
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
              </Button>
            ) : (
              <Button
                render={<Link href="/login" />}
                nativeButton={false}
                size="sm"
              >
                <span>Sign in</span>
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-12 px-4 py-14 sm:px-6">
        <div className="animate-fade-up mx-auto max-w-2xl space-y-5 text-center">
          <Badge variant="secondary" className="gap-1.5 px-3 py-1">
            <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} />
            <span>Lightweight Collaborative Docs</span>
          </Badge>
          <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">
            Write, import, and share team specs without the bloat.
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            A focused workspace inspired by Google Docs—complete with rich-text
            editing, instant <code className="font-mono">.txt</code>,{" "}
            <code className="font-mono">.md</code>, and{" "}
            <code className="font-mono">.docx</code> imports, and clear
            Owner/Editor/Viewer sharing.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              render={<Link href={user ? "/documents" : "/login"} />}
              nativeButton={false}
              size="lg"
            >
              <span>{user ? "Go to Dashboard" : "Launch Demo Workspace"}</span>
              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="animate-fade-up rounded-3xl shadow-xs transition-all duration-200  hover:shadow-md" style={{ animationDelay: "60ms" }}>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <HugeiconsIcon icon={File01Icon} strokeWidth={2} />
              </div>
              <CardTitle className="font-heading text-lg">
                Rich-Text Editing
              </CardTitle>
              <CardDescription>
                Format with bold, italic, underline, H1–H3 headings, bulleted
                and numbered lists, plus debounced autosave.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="animate-fade-up rounded-3xl shadow-xs transition-all duration-200  hover:shadow-md" style={{ animationDelay: "120ms" }}>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                <HugeiconsIcon icon={FileImportIcon} strokeWidth={2} />
              </div>
              <CardTitle className="font-heading text-lg">
                File Import Workflow
              </CardTitle>
              <CardDescription>
                Convert <code className="font-mono">.txt</code>,{" "}
                <code className="font-mono">.md</code>, or{" "}
                <code className="font-mono">.docx</code> files into editable
                documents or insert them into active drafts.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="animate-fade-up rounded-3xl shadow-xs transition-all duration-200  hover:shadow-md" style={{ animationDelay: "180ms" }}>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                <HugeiconsIcon icon={Share08Icon} strokeWidth={2} />
              </div>
              <CardTitle className="font-heading text-lg">
                Intentional Sharing
              </CardTitle>
              <CardDescription>
                Clearly distinguishes Owned vs. Shared documents with server-enforced{" "}
                Owner, Editor, and Viewer permissions.
              </CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        </div>
      </main>
    </div>
  )
}
