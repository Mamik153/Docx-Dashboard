import { describe, expect, it } from "bun:test"
import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TextRun,
} from "docx"
import JSZip from "jszip"

import { siteConfig } from "@/config/site"
import { ValidationError } from "@/lib/api-response"
import {
  parseDocumentUpload,
  sanitizeDocumentHtml,
} from "@/lib/parsers/document-import"

async function createMinimalDocxBuffer(paragraphText: string): Promise<Buffer> {
  const zip = new JSZip()

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  )

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  )

  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:r><w:t>${paragraphText}</w:t></w:r>
    </w:p>
  </w:body>
</w:document>`
  )

  return zip.generateAsync({ type: "nodebuffer" })
}

describe("Document import parser (.txt, .md, .docx)", () => {
  it("parses .txt files into sanitized paragraphs and word count", async () => {
    const parsed = await parseDocumentUpload({
      fileName: "meeting-notes.txt",
      buffer: Buffer.from("Hello team\n\nSecond paragraph with <script>alert(1)</script>"),
    })

    expect(parsed.suggestedTitle).toBe("meeting-notes")
    expect(parsed.extension).toBe(".txt")
    expect(parsed.contentHtml).toContain("<p>Hello team</p>")
    expect(parsed.contentHtml).not.toContain("<script>")
    expect(parsed.wordCount).toBeGreaterThan(4)
  })

  it("parses .md files into rich HTML and strips unsafe tags", async () => {
    const md = `# Launch Plan\n\n- **Bold** item\n- *Italic* item\n\n<script>evil()</script>`
    const parsed = await parseDocumentUpload({
      fileName: "launch-plan.md",
      buffer: Buffer.from(md),
    })

    expect(parsed.suggestedTitle).toBe("launch-plan")
    expect(parsed.contentHtml).toContain("<h1>Launch Plan</h1>")
    expect(parsed.contentHtml).toContain("<strong>Bold</strong>")
    expect(parsed.contentHtml).toContain("<em>Italic</em>")
    expect(parsed.contentHtml).not.toContain("<script>")
  })

  it("parses valid .docx files via mammoth", async () => {
    const docxBuffer = await createMinimalDocxBuffer(
      "Imported directly from Word document"
    )
    const parsed = await parseDocumentUpload({
      fileName: "product-brief.docx",
      buffer: docxBuffer,
    })

    expect(parsed.suggestedTitle).toBe("product-brief")
    expect(parsed.extension).toBe(".docx")
    expect(parsed.contentHtml).toContain("Imported directly from Word document")
  })

  it("rejects unsupported extensions, empty buffers, and oversized files", async () => {
    await expect(
      parseDocumentUpload({
        fileName: "archive.pdf",
        buffer: Buffer.from("fake pdf"),
      })
    ).rejects.toBeInstanceOf(ValidationError)

    await expect(
      parseDocumentUpload({
        fileName: "empty.txt",
        buffer: Buffer.alloc(0),
      })
    ).rejects.toBeInstanceOf(ValidationError)

    await expect(
      parseDocumentUpload({
        fileName: "huge.txt",
        buffer: Buffer.alloc(siteConfig.upload.maxBytes + 1, "a"),
      })
    ).rejects.toBeInstanceOf(ValidationError)
  })

  it("preserves images, tables, and safe links while stripping unsafe scripts", () => {
    const dirty = `
      <p>Visit <a href="https://ajaia.dev">Ajaia</a> or <a href="javascript:alert(1)">bad</a></p>
      <img src="/api/v1/uploads/images/diagram.png" alt="Architecture" width="360" height="240" />
      <table><thead><tr><th>Feature</th><th>Status</th></tr></thead><tbody><tr><td>Tables</td><td>Ready</td></tr></tbody></table>
      <script>alert("xss")</script>
    `
    const clean = sanitizeDocumentHtml(dirty)
    expect(clean).toContain('href="https://ajaia.dev"')
    expect(clean).not.toContain("javascript:alert")
    expect(clean).toContain('src="/api/v1/uploads/images/diagram.png"')
    expect(clean).toContain('width="360"')
    expect(clean).toContain('height="240"')
    expect(clean).toContain("<table>")
    expect(clean).toContain("<th>Feature</th>")
    expect(clean).not.toContain("<script>")
  })

  it("preserves font sizes, underline, alignment, and hyperlinks when importing styled .docx files", async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: "Large Centered Title",
                  size: 48, // 24pt -> 32px
                  bold: true,
                  underline: {},
                }),
              ],
            }),
            new Paragraph({
              indent: { left: 720 },
              children: [
                new TextRun({ text: "Small note ", size: 20 }), // 10pt -> 13px
                new ExternalHyperlink({
                  link: "https://apple.com/in/shop/buy-mac",
                  children: [
                    new TextRun({
                      text: "Buy MacBook Pro",
                      style: "Hyperlink",
                    }),
                  ],
                }),
              ],
            }),
          ],
        },
      ],
    })

    const buffer = await Packer.toBuffer(doc)
    const parsed = await parseDocumentUpload({
      fileName: "styled-import.docx",
      buffer,
    })

    expect(parsed.contentHtml).toContain('data-align="center"')
    expect(parsed.contentHtml).toContain('data-font-size="32"')
    expect(parsed.contentHtml).toContain("<u>")
    expect(parsed.contentHtml).toContain('data-indent="1"')
    expect(parsed.contentHtml).toContain('data-font-size="13"')
    expect(parsed.contentHtml).toContain(
      'href="https://apple.com/in/shop/buy-mac"'
    )
    expect(parsed.contentHtml).toContain('target="_blank"')
  })

  it("normalizes inline font-size styles and bare www links during HTML sanitization", () => {
    const html = `
      <p><span style="font-size: 18pt">Title Span</span> <a href="www.example.com/docs">Docs</a></p>
    `
    const clean = sanitizeDocumentHtml(html)
    expect(clean).toContain('data-font-size="24"')
    expect(clean).toContain('href="https://www.example.com/docs"')
  })
})
