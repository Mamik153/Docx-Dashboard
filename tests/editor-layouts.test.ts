import { describe, expect, it } from "bun:test"

import { toSafeExternalUrl } from "@/features/documents/components/editor/editor-link-popup"
import { normalizeFontSizePx } from "@/features/documents/components/editor/font-size-extension"
import { computeGroupEffectiveLayout } from "@/features/documents/components/editor/image-group-layout"
import { createDocument } from "@/features/documents/service"
import { createIsolatedDatabase } from "@/lib/db"
import { exportDocument } from "@/lib/exporters/document-export"
import { sanitizeDocumentHtml } from "@/lib/parsers/document-import"

const SAMPLE_PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

describe("Editor alignment, indentation, and smart multi-image layouts", () => {
  it("computes side-by-side vs stacked layouts for 2, 3, and 4 images based on available space", () => {
    // 2 unresized images with ample space -> side by side (duo)
    expect(
      computeGroupEffectiveLayout({
        count: 2,
        storedLayout: "auto",
        containerWidth: 680,
        childWidths: [null, null],
      })
    ).toBe("duo")

    // 2 resized images that fit side by side -> duo
    expect(
      computeGroupEffectiveLayout({
        count: 2,
        storedLayout: "auto",
        containerWidth: 680,
        childWidths: [280, 300],
      })
    ).toBe("duo")

    // 2 images where one was resized too wide for side-by-side -> stacked
    expect(
      computeGroupEffectiveLayout({
        count: 2,
        storedLayout: "auto",
        containerWidth: 680,
        childWidths: [500, 300],
      })
    ).toBe("stack")

    // 3 images -> 1 large left + 2 stacked right (trio)
    expect(
      computeGroupEffectiveLayout({
        count: 3,
        storedLayout: "auto",
        containerWidth: 680,
        childWidths: [null, null, null],
      })
    ).toBe("trio")

    // 4 images -> 2x2 grid (quad)
    expect(
      computeGroupEffectiveLayout({
        count: 4,
        storedLayout: "auto",
        containerWidth: 680,
        childWidths: [null, null, null, null],
      })
    ).toBe("quad")

    // Narrow viewport or explicit stack override -> stack
    expect(
      computeGroupEffectiveLayout({
        count: 4,
        storedLayout: "auto",
        containerWidth: 380,
        childWidths: [null, null, null, null],
      })
    ).toBe("stack")
    expect(
      computeGroupEffectiveLayout({
        count: 3,
        storedLayout: "stack",
        containerWidth: 680,
        childWidths: [null, null, null],
      })
    ).toBe("stack")
  })

  it("preserves align, indent, and image-group attributes while stripping unsafe styles/scripts", () => {
    const html = `
      <h1 data-align="center" data-indent="1">Centered Heading</h1>
      <p data-align="justify" data-indent="2" style="color:red">Aligned text</p>
      <div data-image-group="" data-layout="auto">
        <img src="/api/v1/uploads/images/one.png" data-align="center" width="320" height="180" />
        <img src="/api/v1/uploads/images/two.png" width="320" height="180" />
      </div>
      <script>evil()</script>
    `
    const clean = sanitizeDocumentHtml(html)
    expect(clean).toContain('data-align="center"')
    expect(clean).toContain('data-align="justify"')
    expect(clean).toContain('data-indent="2"')
    expect(clean).toContain("data-image-group")
    expect(clean).toContain('data-layout="auto"')
    expect(clean).not.toContain("style=")
    expect(clean).not.toContain("<script>")
  })

  it("exports grouped images and aligned/indented paragraphs across MD, DOCX, and PDF", async () => {
    const { db, client } = await createIsolatedDatabase()

    try {
      const doc = await createDocument(db, "user_alice", {
        title: "Gallery & Alignment Spec",
        category: "Design",
        status: "Draft",
        contentJson: {
          type: "doc",
          content: [
            {
              type: "heading",
              attrs: { level: 1, textAlign: "center", indent: 0 },
              content: [{ type: "text", text: "Visual Showcase" }],
            },
            {
              type: "paragraph",
              attrs: { textAlign: "right", indent: 2 },
              content: [{ type: "text", text: "Aligned and indented caption" }],
            },
            {
              type: "imageGroup",
              attrs: { layout: "auto" },
              content: [
                {
                  type: "image",
                  attrs: {
                    src: SAMPLE_PNG_DATA_URI,
                    alt: "Hero Left",
                    width: 400,
                    height: 300,
                  },
                },
                {
                  type: "image",
                  attrs: {
                    src: SAMPLE_PNG_DATA_URI,
                    alt: "Top Right",
                    width: 240,
                    height: 180,
                  },
                },
                {
                  type: "image",
                  attrs: {
                    src: SAMPLE_PNG_DATA_URI,
                    alt: "Bottom Right",
                    width: 240,
                    height: 180,
                  },
                },
              ],
            },
          ],
        },
        contentHtml: "<p>Visual Showcase</p>",
      })

      const md = await exportDocument(doc, "md")
      const mdText = md.buffer.toString("utf-8")
      expect(mdText).toContain("![Hero Left]")
      expect(mdText).toContain("![Top Right]")
      expect(mdText).toContain("![Bottom Right]")

      const docx = await exportDocument(doc, "docx")
      expect(docx.buffer.subarray(0, 2).toString("utf-8")).toBe("PK")

      const pdf = await exportDocument(doc, "pdf")
      expect(pdf.buffer.subarray(0, 5).toString("utf-8")).toBe("%PDF-")
    } finally {
      client.close()
    }
  })

  it("normalizes font sizes (px/pt) and external link URLs safely", () => {
    expect(normalizeFontSizePx("18px")).toBe(18)
    expect(normalizeFontSizePx("18pt")).toBe(24)
    expect(normalizeFontSizePx(4)).toBe(10)
    expect(normalizeFontSizePx(120)).toBe(72)
    expect(toSafeExternalUrl("apple.com/mac")).toBe("https://apple.com/mac")
    expect(toSafeExternalUrl("https://ajaia.dev")).toBe("https://ajaia.dev")
  })
})
