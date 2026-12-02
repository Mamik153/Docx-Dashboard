export const siteConfig = {
  name: "Ajaia Docs",
  tagline: "Collaborative team documents without the clutter.",
  description:
    "A lightweight collaborative document workspace with rich formatting, file imports, and clear owner/editor/viewer sharing.",
  upload: {
    maxBytes: 5 * 1024 * 1024, // 5 MB
    maxLabel: "5 MB",
    supportedExtensions: [".txt", ".md", ".docx"] as const,
    acceptAttribute:
      ".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  imageUpload: {
    maxBytes: 3 * 1024 * 1024, // 3 MB
    maxLabel: "3 MB",
    supportedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".gif"] as const,
    supportedMimeTypes: [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
    ] as const,
  },
  autosaveDebounceMs: 800,
  storageQuotaBytes: 5 * 1024 * 1024 * 1024,
} as const

export type SupportedUploadExtension =
  (typeof siteConfig.upload.supportedExtensions)[number]
