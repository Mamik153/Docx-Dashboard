import { describe, expect, it } from "bun:test"

import {
  createDocument,
  deleteDocument,
  getDocumentForUser,
  listDocumentsForUser,
  revokeDocumentShare,
  updateDocument,
  upsertDocumentShare,
} from "@/features/documents/service"
import { ForbiddenError, NotFoundError } from "@/lib/api-response"
import { createIsolatedDatabase } from "@/lib/db"

describe("Documents & sharing persistence service", () => {
  it("supports create, edit, rename, and persistence across reads", async () => {
    const { db, client } = await createIsolatedDatabase()

    try {
      const created = await createDocument(db, "user_alice", {
        title: "Sprint Goals",
        category: "Product",
        status: "Draft",
      })

      expect(created.accessRole).toBe("owner")
      expect(created.title).toBe("Sprint Goals")

      const richJson = {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 1 },
            content: [{ type: "text", text: "Q1 Goals" }],
          },
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Ship " },
              {
                type: "text",
                marks: [{ type: "bold" }],
                text: "rich editing",
              },
            ],
          },
        ],
      }

      const updated = await updateDocument(db, created.id, "user_alice", {
        title: "Q1 Sprint Goals",
        contentJson: richJson,
        contentHtml: "<h1>Q1 Goals</h1><p>Ship <strong>rich editing</strong></p>",
      })

      expect(updated.title).toBe("Q1 Sprint Goals")
      expect(updated.wordCount).toBe(5)

      const reloaded = await getDocumentForUser(db, created.id, "user_alice")
      expect(reloaded.title).toBe("Q1 Sprint Goals")
      expect(reloaded.contentHtml).toContain("<strong>rich editing</strong>")
    } finally {
      client.close()
    }
  })

  it("enforces viewer vs editor vs owner sharing permissions", async () => {
    const { db, client } = await createIsolatedDatabase()

    try {
      const doc = await createDocument(db, "user_alice", {
        title: "Design Review",
        category: "Design",
        status: "Draft",
      })

      // Bob cannot read before sharing
      await expect(
        getDocumentForUser(db, doc.id, "user_bob")
      ).rejects.toBeInstanceOf(ForbiddenError)

      // Alice shares with Bob as Viewer
      await upsertDocumentShare(db, doc.id, "user_alice", {
        targetEmail: "bob@ajaia.dev",
        role: "viewer",
      })

      const bobSharedList = await listDocumentsForUser(db, "user_bob", {
        scope: "shared",
      })
      expect(bobSharedList.documents.some((d) => d.id === doc.id)).toBe(true)

      const bobView = await getDocumentForUser(db, doc.id, "user_bob")
      expect(bobView.accessRole).toBe("viewer")

      // Viewer cannot edit content
      await expect(
        updateDocument(db, doc.id, "user_bob", {
          contentHtml: "<p>Unauthorized edit</p>",
        })
      ).rejects.toBeInstanceOf(ForbiddenError)

      // Upgrade Bob to Editor
      await upsertDocumentShare(db, doc.id, "user_alice", {
        targetUserId: "user_bob",
        role: "editor",
      })

      // Editor can edit body
      const afterEdit = await updateDocument(db, doc.id, "user_bob", {
        contentHtml: "<p>Collaborative edit by Bob</p>",
      })
      expect(afterEdit.contentHtml).toContain("Collaborative edit by Bob")

      // Editor still cannot rename or delete
      await expect(
        updateDocument(db, doc.id, "user_bob", { title: "Hijacked" })
      ).rejects.toBeInstanceOf(ForbiddenError)

      await expect(
        deleteDocument(db, doc.id, "user_bob")
      ).rejects.toBeInstanceOf(ForbiddenError)

      // Owner revokes Bob's access
      await revokeDocumentShare(db, doc.id, "user_alice", "user_bob")
      await expect(
        getDocumentForUser(db, doc.id, "user_bob")
      ).rejects.toBeInstanceOf(ForbiddenError)

      // Owner deletes document
      await deleteDocument(db, doc.id, "user_alice")
      await expect(
        getDocumentForUser(db, doc.id, "user_alice")
      ).rejects.toBeInstanceOf(NotFoundError)
    } finally {
      client.close()
    }
  })
})
