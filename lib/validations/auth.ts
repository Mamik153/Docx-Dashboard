import { z } from "zod"

export const loginSchema = z
  .object({
    userId: z.string().min(1).optional(),
    email: z.string().trim().email("Please enter a valid email address").optional(),
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(60, "Name must be 60 characters or fewer")
      .optional(),
    roleTitle: z.string().trim().max(40).optional(),
  })
  .refine((val) => Boolean(val.userId || val.email), {
    message: "Select a demo user or provide an email address",
  })

export type LoginInput = z.infer<typeof loginSchema>
