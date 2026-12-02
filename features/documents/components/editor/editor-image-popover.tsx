"use client"

import { useRef, useState, type FormEvent } from "react"
import type { Editor } from "@tiptap/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ImageAdd01Icon, Upload02Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { uploadEditorImageFile } from "./editor-image-upload"
import { insertImagesSmartly } from "./insert-images"

interface EditorImagePopoverProps {
  editor: Editor | null
}

export function EditorImagePopover({ editor }: EditorImagePopoverProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState("")
  const [alt, setAlt] = useState("")
  const [uploading, setUploading] = useState(false)

  async function handleImageUpload(files: FileList | null) {
    const selected = files ? Array.from(files) : []
    if (selected.length === 0 || !editor) return
    setUploading(true)
    try {
      const uploaded = await Promise.all(
        selected.map(async (file) => ({
          src: await uploadEditorImageFile(file),
          alt: alt.trim() || file.name,
        }))
      )
      insertImagesSmartly(editor, uploaded)
      toast.success(
        uploaded.length > 1
          ? `${uploaded.length} images inserted`
          : "Image inserted"
      )
      setUrl("")
      setAlt("")
      setOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload image")
    } finally {
      setUploading(false)
    }
  }

  function handleInsertImageUrl(e: FormEvent) {
    e.preventDefault()
    if (!editor || !url.trim()) return
    const trimmed = url.trim()
    if (
      !/^https?:\/\//i.test(trimmed) &&
      !trimmed.startsWith("/api/v1/uploads/images/")
    ) {
      toast.error("Please enter a valid http:// or https:// image URL")
      return
    }
    insertImagesSmartly(editor, [
      { src: trimmed, alt: alt.trim() || "Embedded image" },
    ])
    toast.success("Image inserted")
    setUrl("")
    setAlt("")
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Insert image"
                  className="transition-transform duration-100 active:scale-95"
                />
              }
            >
              <HugeiconsIcon icon={ImageAdd01Icon} strokeWidth={2} />
            </PopoverTrigger>
          }
        />
        <TooltipContent>Insert image</TooltipContent>
      </Tooltip>
      <PopoverContent className="w-80">
        <PopoverHeader>
          <PopoverTitle className="font-heading text-sm">
            Insert image
          </PopoverTitle>
        </PopoverHeader>
        <Tabs defaultValue="upload" className="space-y-3">
          <TabsList className="w-full">
            <TabsTrigger value="upload" className="flex-1">
              Upload
            </TabsTrigger>
            <TabsTrigger value="url" className="flex-1">
              By URL
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="img-alt-upload" className="text-xs">
                Alt text (optional)
              </Label>
              <Input
                id="img-alt-upload"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Architecture diagram"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={uploading}
              onClick={() => imageInputRef.current?.click()}
            >
              <HugeiconsIcon icon={Upload02Icon} strokeWidth={2} />
              <span>
                {uploading ? "Uploading..." : "Choose PNG, JPG, WEBP, GIF"}
              </span>
            </Button>
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const files = e.target.files
                void handleImageUpload(files).finally(() => {
                  e.target.value = ""
                })
              }}
            />
          </TabsContent>

          <TabsContent value="url">
            <form onSubmit={handleInsertImageUrl} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="img-url" className="text-xs">
                  Image URL
                </Label>
                <Input
                  id="img-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/diagram.png"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="img-alt-url" className="text-xs">
                  Alt text (optional)
                </Label>
                <Input
                  id="img-alt-url"
                  value={alt}
                  onChange={(e) => setAlt(e.target.value)}
                  placeholder="Diagram"
                />
              </div>
              <Button
                type="submit"
                size="sm"
                className="w-full"
                disabled={!url.trim()}
              >
                Insert image
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </PopoverContent>
    </Popover>
  )
}
