import { siteConfig } from "@/config/site"

export async function uploadEditorImageFile(file: File): Promise<string> {
  if (file.size > siteConfig.imageUpload.maxBytes) {
    throw new Error(`Image exceeds ${siteConfig.imageUpload.maxLabel} limit`)
  }
  const formData = new FormData()
  formData.append("file", file)
  const res = await fetch("/api/v1/uploads/images", {
    method: "POST",
    body: formData,
    credentials: "same-origin",
  })
  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.data?.url) {
    throw new Error(json?.error?.message ?? "Failed to upload image")
  }
  return json.data.url as string
}
