import { count } from "drizzle-orm"
import type { LibSQLDatabase } from "drizzle-orm/libsql"

import * as schema from "./schema"

type DbInstance = LibSQLDatabase<typeof schema>

const SEED_USERS = [
  {
    id: "user_alice",
    name: "Alice Chen",
    email: "alice@ajaia.dev",
    roleTitle: "Product Lead",
    avatarColor: "#4f46e5",
  },
  {
    id: "user_bob",
    name: "Bob Patel",
    email: "bob@ajaia.dev",
    roleTitle: "Staff Engineer",
    avatarColor: "#0ea5e9",
  },
  {
    id: "user_carol",
    name: "Carol Rivera",
    email: "carol@ajaia.dev",
    roleTitle: "Design Lead",
    avatarColor: "#10b981",
  },
] as const

export const SEED_FOLDERS = [
  {
    id: "folder_product",
    name: "Product",
    color: "#4f46e5",
    createdBy: "user_alice",
  },
  {
    id: "folder_engineering",
    name: "Engineering",
    color: "#0ea5e9",
    createdBy: "user_bob",
  },
  {
    id: "folder_design",
    name: "Design",
    color: "#10b981",
    createdBy: "user_carol",
  },
  {
    id: "folder_operations",
    name: "Operations",
    color: "#f59e0b",
    createdBy: "user_alice",
  },
] as const

function buildParagraphDoc(
  blocks: Array<{
    heading?: { level: 1 | 2 | 3; text: string }
    paragraph?: string
    bullets?: string[]
  }>
) {
  const content: Record<string, unknown>[] = []
  const htmlParts: string[] = []
  const textParts: string[] = []

  for (const block of blocks) {
    if (block.heading) {
      content.push({
        type: "heading",
        attrs: { level: block.heading.level },
        content: [{ type: "text", text: block.heading.text }],
      })
      htmlParts.push(
        `<h${block.heading.level}>${block.heading.text}</h${block.heading.level}>`
      )
      textParts.push(block.heading.text)
    }
    if (block.paragraph) {
      content.push({
        type: "paragraph",
        content: [{ type: "text", text: block.paragraph }],
      })
      htmlParts.push(`<p>${block.paragraph}</p>`)
      textParts.push(block.paragraph)
    }
    if (block.bullets && block.bullets.length > 0) {
      content.push({
        type: "bulletList",
        content: block.bullets.map((item) => ({
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: item }] },
          ],
        })),
      })
      htmlParts.push(
        `<ul>${block.bullets.map((item) => `<li><p>${item}</p></li>`).join("")}</ul>`
      )
      textParts.push(block.bullets.join(" "))
    }
  }

  const plainText = textParts.join(" ").trim()
  const wordCount = plainText ? plainText.split(/\s+/).length : 0

  return {
    contentJson: JSON.stringify({ type: "doc", content }),
    contentHtml: htmlParts.join(""),
    contentText: plainText,
    wordCount,
  }
}

export async function seedFoldersIfEmpty(db: DbInstance) {
  const [{ total: folderTotal }] = await db
    .select({ total: count() })
    .from(schema.folders)

  if (folderTotal > 0) return

  const [{ total: userTotal }] = await db
    .select({ total: count() })
    .from(schema.users)
  if (userTotal === 0) return

  const now = Date.now()
  await db.insert(schema.folders).values(
    SEED_FOLDERS.map((f, idx) => ({
      ...f,
      createdAt: now - (5 - idx) * 60 * 60 * 1000,
    }))
  )
}

export async function seedDatabase(db: DbInstance) {
  const [{ total }] = await db
    .select({ total: count() })
    .from(schema.users)

  if (total > 0) {
    await seedFoldersIfEmpty(db)
    return
  }

  const now = Date.now()
  const hour = 60 * 60 * 1000
  const min = 60 * 1000

  await db.insert(schema.users).values(
    SEED_USERS.map((u, idx) => ({
      ...u,
      createdAt: now - (7 - idx) * 24 * hour,
    }))
  )

  await db.insert(schema.folders).values(
    SEED_FOLDERS.map((f, idx) => ({
      ...f,
      createdAt: now - (5 - idx) * hour,
    }))
  )

  const doc1Content = buildParagraphDoc([
    { heading: { level: 1, text: "Q4 Collaborative Workspace Spec" } },
    {
      heading: { level: 2, text: "Introduction" },
      paragraph:
        "Ajaia Docs gives product, engineering, and design teams a fast shared canvas for specs, RFCs, and meeting notes without enterprise bloat.",
    },
    {
      heading: { level: 2, text: "Core Capabilities" },
      bullets: [
        "Rich formatting with headings, bold, italic, underline, tables, images, links, and lists",
        "Zero-friction file import & export for .txt, .md, .docx, and .pdf drafts",
        "Explicit Owner, Editor, and Viewer sharing permissions enforced on the server",
      ],
    },
  ])

  const doc2Content = buildParagraphDoc([
    { heading: { level: 1, text: "BFF & Persistence Architecture RFC" } },
    {
      heading: { level: 2, text: "Decision Summary" },
      paragraph:
        "All document mutations, file parsing, and RBAC sharing checks live inside Next.js App Router BFF handlers backed by SQLite and Drizzle ORM.",
    },
    {
      heading: { level: 3, text: "Key Safeguards" },
      bullets: [
        "Every PATCH and DELETE validates session identity and document role",
        "Uploaded Markdown and DOCX files are sanitized server-side before storage",
      ],
    },
  ])

  const doc3Content = buildParagraphDoc([
    { heading: { level: 1, text: "Typography & RTL Guidelines" } },
    {
      paragraph:
        "We pair Outfit headings with Source Sans 3 body text and CSS logical properties (ms, me, ps, pe) so layouts adapt cleanly in both LTR and RTL.",
    },
    {
      bullets: [
        "Use shadcn primitives consistently across cards, tables, and dialogs",
        "Keep paper canvas width around 768px for comfortable long-form reading",
      ],
    },
  ])

  const doc4Content = buildParagraphDoc([
    { heading: { level: 1, text: "Weekly Product & Eng Sync" } },
    {
      paragraph:
        "Action items from Monday triage: ship document import flow, finalize viewer read-only banner, and verify SQLite persistence across restarts.",
    },
  ])

  await db.insert(schema.documents).values([
    {
      id: "doc_q4_spec",
      title: "Q4 Collaborative Workspace Spec",
      category: "Product",
      folderId: "folder_product",
      status: "In Progress",
      ...doc1Content,
      ownerId: "user_alice",
      sourceFileName: null,
      createdAt: now - 48 * hour,
      updatedAt: now - 12 * min,
    },
    {
      id: "doc_bff_rfc",
      title: "BFF & Persistence Architecture RFC",
      category: "Engineering",
      folderId: "folder_engineering",
      status: "Review",
      ...doc2Content,
      ownerId: "user_bob",
      sourceFileName: "architecture-rfc.md",
      createdAt: now - 36 * hour,
      updatedAt: now - 45 * min,
    },
    {
      id: "doc_rtl_guide",
      title: "Typography & RTL Guidelines",
      category: "Design",
      folderId: "folder_design",
      status: "Complete",
      ...doc3Content,
      ownerId: "user_carol",
      sourceFileName: null,
      createdAt: now - 24 * hour,
      updatedAt: now - 2 * hour,
    },
    {
      id: "doc_weekly_sync",
      title: "Weekly Product & Eng Sync",
      category: "Operations",
      folderId: "folder_operations",
      status: "Draft",
      ...doc4Content,
      ownerId: "user_alice",
      sourceFileName: null,
      createdAt: now - 10 * hour,
      updatedAt: now - 4 * hour,
    },
  ])

  await db.insert(schema.documentShares).values([
    {
      id: "share_1",
      documentId: "doc_q4_spec",
      userId: "user_bob",
      role: "editor",
      createdAt: now - 24 * hour,
    },
    {
      id: "share_2",
      documentId: "doc_q4_spec",
      userId: "user_carol",
      role: "viewer",
      createdAt: now - 20 * hour,
    },
    {
      id: "share_3",
      documentId: "doc_bff_rfc",
      userId: "user_alice",
      role: "viewer",
      createdAt: now - 18 * hour,
    },
    {
      id: "share_4",
      documentId: "doc_rtl_guide",
      userId: "user_alice",
      role: "editor",
      createdAt: now - 6 * hour,
    },
  ])

  await db.insert(schema.documentActivities).values([
    {
      id: "act_1",
      documentId: "doc_q4_spec",
      actorId: "user_bob",
      action: "edited",
      detail: "Updated core capabilities list",
      createdAt: now - 12 * min,
    },
    {
      id: "act_2",
      documentId: "doc_bff_rfc",
      actorId: "user_bob",
      action: "imported",
      detail: "Imported from architecture-rfc.md",
      createdAt: now - 45 * min,
    },
    {
      id: "act_3",
      documentId: "doc_rtl_guide",
      actorId: "user_carol",
      action: "shared",
      detail: "Granted Editor access to Alice Chen",
      createdAt: now - 2 * hour,
    },
    {
      id: "act_4",
      documentId: "doc_weekly_sync",
      actorId: "user_alice",
      action: "created",
      detail: "Created draft document",
      createdAt: now - 4 * hour,
    },
  ])
}
