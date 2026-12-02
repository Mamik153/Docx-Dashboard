import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core"

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  roleTitle: text("role_title").notNull().default("Member"),
  avatarColor: text("avatar_color").notNull().default("#4f46e5"),
  createdAt: integer("created_at").notNull(),
})

export const folders = sqliteTable("folders", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#4f46e5"),
  createdBy: text("created_by")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(),
})

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("Product"),
  folderId: text("folder_id").references(() => folders.id, {
    onDelete: "set null",
  }),
  status: text("status").notNull().default("Draft"),
  contentJson: text("content_json").notNull(),
  contentHtml: text("content_html").notNull(),
  contentText: text("content_text").notNull(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  sourceFileName: text("source_file_name"),
  wordCount: integer("word_count").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
})

export const documentShares = sqliteTable(
  "document_shares",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["viewer", "editor"] }).notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("document_shares_doc_user_idx").on(
      table.documentId,
      table.userId
    ),
  ]
)

export const documentActivities = sqliteTable("document_activities", {
  id: text("id").primaryKey(),
  documentId: text("document_id")
    .notNull()
    .references(() => documents.id, { onDelete: "cascade" }),
  actorId: text("actor_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  action: text("action", {
    enum: ["created", "edited", "renamed", "imported", "shared", "revoked", "moved"],
  }).notNull(),
  detail: text("detail").notNull(),
  createdAt: integer("created_at").notNull(),
})
