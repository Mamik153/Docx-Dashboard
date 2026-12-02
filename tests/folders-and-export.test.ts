import { describe, expect, it } from "bun:test"

import {
  createFolder,
  deleteFolder,
  listFoldersForUser,
} from "@/features/documents/folders-service"
import {
  createDocument,
  getDocumentForUser,
  listDocumentsForUser,
  updateDocument,
  upsertDocumentShare,
} from "@/features/documents/service"
import { ForbiddenError, ValidationError } from "@/lib/api-response"
import { createIsolatedDatabase } from "@/lib/db"
import { exportDocument } from "@/lib/exporters/document-export"
import { parseDocumentUpload } from "@/lib/parsers/document-import"

// 1x1 transparent PNG data URI for embedded image export test
const SAMPLE_PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

describe("Folders & document export (DOCX, PDF, MD)", () => {
  it("creates custom folders, moves docs, filters by folder, and unfiles on delete", async () => {
    const { db, client } = await createIsolatedDatabase()

    try {
      const folder = await createFolder(db, "user_alice", {
        name: "Q1 Launches",
        color: "#8b5cf6",
      })
      expect(folder.name).toBe("Q1 Launches")

      // Duplicate case-insensitive name rejected
      await expect(
        createFolder(db, "user_alice", {
          name: "q1 launches",
          color: "#4f46e5",
        })
      ).rejects.toBeInstanceOf(ValidationError)

      const doc = await createDocument(db, "user_alice", {
        title: "Launch Checklist",
        category: "Product",
        status: "Draft",
      })

      // Share with Bob as editor; Bob cannot move folders (owner-only)
      await upsertDocumentShare(db, doc.id, "user_alice", {
        targetUserId: "user_bob",
        role: "editor",
      })
      await expect(
        updateDocument(db, doc.id, "user_bob", { folderId: folder.id })
      ).rejects.toBeInstanceOf(ForbiddenError)

      // Alice moves doc into Q1 Launches
      const moved = await updateDocument(db, doc.id, "user_alice", {
        folderId: folder.id,
      })
      expect(moved.folderId).toBe(folder.id)
      expect(moved.folder?.name).toBe("Q1 Launches")

      const filtered = await listDocumentsForUser(db, "user_alice", {
        folderId: folder.id,
      })
      expect(filtered.documents.some((d) => d.id === doc.id)).toBe(true)

      const folderList = await listFoldersForUser(db, "user_alice")
      const launchFolder = folderList.find((f) => f.id === folder.id)
      expect(launchFolder?.documentCount).toBe(1)

      // Deleting custom folder unfiles doc rather than deleting it
      await deleteFolder(db, folder.id, "user_alice")
      const reloaded = await getDocumentForUser(db, doc.id, "user_alice")
      expect(reloaded.folderId).toBeNull()
    } finally {
      client.close()
    }
  })

  it("exports rich documents (images, tables, links) to .md, .docx, and .pdf", async () => {
    const { db, client } = await createIsolatedDatabase()

    try {
      const created = await createDocument(db, "user_alice", {
        title: "Rich Export Spec",
        category: "Product",
        status: "Draft",
        contentJson: {
          type: "doc",
          content: [
            {
              type: "heading",
              attrs: { level: 2 },
              content: [{ type: "text", text: "Overview" }],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Read " },
                {
                  type: "text",
                  marks: [{ type: "link", attrs: { href: "https://ajaia.dev" } }],
                  text: "Ajaia Docs",
                },
              ],
            },
            {
              type: "image",
              attrs: {
                src: SAMPLE_PNG_DATA_URI,
                alt: "Sample Pixel",
                width: 320,
                height: 180,
              },
            },
            {
              type: "table",
              content: [
                {
                  type: "tableRow",
                  content: [
                    {
                      type: "tableHeader",
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "Item" }],
                        },
                      ],
                    },
                    {
                      type: "tableHeader",
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "Owner" }],
                        },
                      ],
                    },
                  ],
                },
                {
                  type: "tableRow",
                  content: [
                    {
                      type: "tableCell",
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "Export Engine" }],
                        },
                      ],
                    },
                    {
                      type: "tableCell",
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "Alice" }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        contentHtml: "<p>Overview</p>",
      })

      // 1. Markdown export
      const md = await exportDocument(created, "md")
      const mdText = md.buffer.toString("utf-8")
      expect(md.fileName).toBe("rich-export-spec.md")
      expect(mdText).toContain("# Rich Export Spec")
      expect(mdText).toContain("[Ajaia Docs](https://ajaia.dev)")
      expect(mdText).toContain("| Item | Owner |")
      expect(mdText).toContain("![Sample Pixel]")

      // 2. DOCX export + round-trip check with mammoth
      const docxOut = await exportDocument(created, "docx")
      expect(docxOut.fileName).toBe("rich-export-spec.docx")
      expect(docxOut.buffer.subarray(0, 2).toString("utf-8")).toBe("PK")
      const roundTrip = await parseDocumentUpload({
        fileName: docxOut.fileName,
        buffer: docxOut.buffer,
      })
      expect(roundTrip.contentHtml).toContain("Rich Export Spec")
      expect(roundTrip.contentHtml).toContain("Export Engine")

      // 3. PDF export
      const pdfOut = await exportDocument(created, "pdf")
      expect(pdfOut.fileName).toBe("rich-export-spec.pdf")
      expect(pdfOut.buffer.subarray(0, 5).toString("utf-8")).toBe("%PDF-")
      expect(pdfOut.buffer.byteLength).toBeGreaterThan(500)
    } finally {
      client.close()
    }
  })
})
