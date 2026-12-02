import { z } from "zod"

export const documentStatusSchema = z.enum([
  "Draft",
  "In Progress",
  "Review",
  "Complete",
])

export const createFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Folder name is required")
    .max(40, "Folder name must be 40 characters or fewer"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a valid hex value")
    .default("#4f46e5"),
})

export const createDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Document title cannot be empty")
    .max(120, "Document title must be 120 characters or fewer")
    .default("Untitled Document"),
  category: z.string().trim().min(1).max(40).default("Product"),
  folderId: z.string().min(1).nullable().optional(),
  status: documentStatusSchema.default("Draft"),
  contentJson: z.record(z.string(), z.unknown()).optional(),
  contentHtml: z.string().optional(),
})

export const updateDocumentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Document title cannot be empty")
      .max(120, "Document title must be 120 characters or fewer")
      .optional(),
    category: z.string().trim().min(1).max(40).optional(),
    folderId: z.string().min(1).nullable().optional(),
    status: documentStatusSchema.optional(),
    contentJson: z.record(z.string(), z.unknown()).optional(),
    contentHtml: z.string().optional(),
  })
  .refine(
    (val) =>
      val.title !== undefined ||
      val.category !== undefined ||
      val.folderId !== undefined ||
      val.status !== undefined ||
      val.contentJson !== undefined ||
      val.contentHtml !== undefined,
    { message: "At least one field must be provided for update" }
  )

export const upsertShareSchema = z
  .object({
    targetUserId: z.string().min(1).optional(),
    targetEmail: z
      .string()
      .trim()
      .email("Valid collaborator email is required")
      .optional(),
    role: z.enum(["viewer", "editor"]),
  })
  .refine((val) => Boolean(val.targetUserId || val.targetEmail), {
    message: "Specify a collaborator user ID or email",
  })

export type CreateFolderInput = z.infer<typeof createFolderSchema>
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>
export type UpsertShareInput = z.infer<typeof upsertShareSchema>
