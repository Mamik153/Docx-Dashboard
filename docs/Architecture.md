# Architecture Note (`Architecture.md`)

## 1. High-Level Architecture

Ajaia Docs follows a clean **App Router + Backend-for-Frontend (BFF)** architecture where `app/` handles routing and HTTP boundaries while domain logic, validation, parsers, exporters, and persistence live in `features/`, `lib/`, and `config/`.

```text
Browser UI (shadcn/ui + TipTap + Zustand)
   │
   ├──► proxy.ts               ──► Server/edge cookie verification (/documents/*, /login)
   │
   └──► app/api/v1/* (BFF)     ──► Zod validation + Session auth (requireSessionUser)
           │
           ├──► features/auth        (User lookup, account switcher, HMAC session cookie)
           ├──► features/documents   (RBAC guards, document CRUD, folders, sharing, activity log)
           ├──► lib/parsers          (.txt, .md, .docx parsing + sanitize-html XSS stripping)
           ├──► lib/exporters        (.docx, .pdf, .md export serializers)
           ├──► uploads/images       (Local ./data/uploads/ PNG/JPG/WEBP/GIF asset storage)
           └──► lib/db               (Drizzle ORM + @libsql/client SQLite ./data/ajaia.db)
```

---

## 2. What Was Prioritized & Why

1. **Server-Authoritative RBAC (`features/documents/permissions.ts`)**:
   - UI state alone is never trusted. Every BFF route checks `resolveDocumentAccess({ ownerId, userId, shareRole })`:
     - `owner`: read, edit body, rename, move folders, change status/category, delete, manage shares, export.
     - `editor`: read, edit body (and insert imported files), export; `403 Forbidden` on rename/folder move/status change/delete/share management.
     - `viewer`: read-only + export; `403 Forbidden` on any `PATCH` or `DELETE`.
   - Folder management (`features/documents/folders-service.ts`) protects seeded default folders and restricts deletion of custom folders to their `createdBy` user, unfiling documents (`ON DELETE SET NULL`) rather than deleting them.
2. **Zero-Friction Persistence & Seeding (`lib/db/index.ts`)**:
   - On first DB access, tables, idempotent schema migrations, and demo workspace records are created so reviewers see realistic Owned vs. Shared documents immediately after `bun run dev`.
   - `next.config.ts` marks `@libsql/client`, `mammoth`, `sanitize-html`, `docx`, and `jspdf` in `serverExternalPackages` for clean Turbopack bundling.
3. **Modular UI & Strict Component Consistency**:
   - Every visible component uses the initialized `shadcn/ui` (`base-maia`, `hugeicons`, `--rtl`) primitives, with dashboard, editor, and sidebar views decomposed into focused modules (`features/documents/components/dashboard/`, `editor/`, `sidebar/`).

---

## 3. Data Model (`lib/db/schema.ts`) & Local Assets

- **`users`**: `id`, `name`, `email` (unique), `role_title`, `avatar_color`, `created_at`
- **`folders`**: `id`, `name`, `color`, `created_by` (FK -> `users.id`), `created_at`
- **`documents`**: `id`, `title`, `category`, `folder_id` (FK -> `folders.id`, `ON DELETE SET NULL`), `status`, `content_json`, `content_html`, `content_text`, `owner_id` (FK -> `users.id`), `source_file_name`, `word_count`, `created_at`, `updated_at`
- **`document_shares`**: `id`, `document_id` (FK -> `documents.id`), `user_id` (FK -> `users.id`), `role` (`viewer | editor`), `created_at` — unique index on `(document_id, user_id)`
- **`document_activities`**: `id`, `document_id`, `actor_id`, `action` (`created | edited | renamed | imported | shared | revoked | moved`), `detail`, `created_at`
- **Local Image Uploads (`./data/uploads/`)**: UUID-named `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` files (<= 3 MB) served via `GET /api/v1/uploads/images/[filename]` with strict filename allowlisting.

---

## 4. Evolution Path to Google Zanzibar-Style ReBAC & Production Scale

If Ajaia Docs moves from a single-team prototype to multi-tenant production:
1. **Database & Object Storage**: Swap `@libsql/client` local `file:` URL to **Turso (libSQL)** or **PostgreSQL** via `DATABASE_URL` with minimal Drizzle changes, and move `./data/uploads` to S3/R2 signed object storage.
2. **Zanzibar-Style ReBAC (Optional Evolution)**: Replace direct `documentShares` lookups inside `resolveDocumentAccess` and `getAccessContext` with a `relation_tuples` table (`doc:<id>#owner@user:<uid>`, `doc:<id>#parent@folder:<fid>`, `folder:<fid>#editor@user:<uid>`) and a `check(subject, relation, object)` evaluator to support transitive folder and group inheritance without changing BFF route contracts.
3. **Real-Time Collaboration & Auth**: Add **optimistic concurrency (`version` column)** or **Yjs WebSocket rooms** (using `y-prosemirror` with TipTap) for multi-cursor live editing, and replace demo session login with OIDC/Passkeys behind the exact same `getSessionUserId()` boundary.
