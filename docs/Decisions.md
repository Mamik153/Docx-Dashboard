# Engineering & Product Decisions (`Decisions.md`)

## 1. Rich-Text Editor: TipTap (ProseMirror) over Raw `contentEditable`

- **Decision**: Use `@tiptap/react` + `@tiptap/starter-kit` v3 (including bundled `Link` and `Underline`) + `@tiptap/extension-table` (`Table`, `TableRow`, `TableHeader`, `TableCell`) + `@tiptap/extension-image` + `@tiptap/extension-placeholder` + `@tiptap/extension-character-count`.
- **Why**: Raw `contentEditable` produces inconsistent HTML across browsers (`<div>` vs `<p>`, `execCommand` quirks) and breaks list nesting and table selection. TipTap provides deterministic ProseMirror schema validation, built-in keyboard shortcuts, undo/redo history, and clean JSON + HTML serialization.
- **Detail**: TipTap v3 `StarterKit` bundles `Underline` and `Link` directly, so we omitted a duplicate `@tiptap/extension-underline` registration in `features/documents/components/tiptap-editor.tsx` (note: `@tiptap/extension-underline` remains in `package.json` from initial setup so `bun.lock` stays unchanged, while only `StarterKit`'s built-in extension is registered at runtime).

## 2. Persistence: Local SQLite via `@libsql/client` + Drizzle ORM

- **Decision**: Store relational data in `./data/ajaia.db` using Drizzle ORM and `@libsql/client`, auto-initializing tables, idempotent schema migrations, and seed data on startup.
- **Why**: Zero external database setup or paid managed DB required for reviewers running `bun run dev` or Docker, full relational integrity (`ON DELETE CASCADE`, `ON DELETE SET NULL` on `documents.folder_id`, unique `(document_id, user_id)` index), and clean portability across both Bun and Node runtimes without native C++ `node-gyp` build issues (`better-sqlite3`) or Turbopack `bun:sqlite` bundling conflicts.

## 3. Authentication & Demo Experience: HMAC-SHA256 HTTP-Only Cookie + Switcher

- **Decision**: Sign `{ userId, exp }` using Web Crypto HMAC-SHA256 in an HTTP-only `SameSite=Lax` cookie (`ajaia_session`), verified in Next.js 16 `proxy.ts` and BFF handlers.
- **Why**: Keeps auth lightweight and reviewer-friendly (one-click login as Alice/Bob/Carol or custom email sign-in, plus an in-app Account Switcher) while demonstrating real server-side session verification and route protection without requiring external OAuth providers or paid auth services.

## 4. File Upload Behavior & Security

- **Decision**: Support `.txt`, `.md` (`marked` with GFM), and `.docx` (`mammoth`) up to 5 MB (`POST /api/v1/documents/import`), usable both to create new documents (`mode=document`) and to insert into existing drafts (`mode=fragment`), sanitized server-side via `sanitize-html`.
- **Why**: Converting uploaded files directly into editable documents (and draft fragments) integrates natively with the core writing workflow rather than acting as passive file storage. Server-side `sanitize-html` strips `<script>`, `javascript:` links, inline handlers, and unsafe attributes while preserving safe links, tables, and images before storage or rendering.

## 5. Dual-Format Storage (`contentJson` + `contentHtml` + `contentText`)

- **Decision**: Persist TipTap's structured JSON alongside sanitized HTML and extracted plain text.
- **Why**:
  - `contentJson` preserves exact ProseMirror node structure when editing in TipTap and drives structured `.docx`, `.pdf`, and `.md` exports.
  - `contentHtml` enables clean hydration from `.md`/`.docx` imports before the first browser edit.
  - `contentText` & `wordCount` power fast search filtering, dashboard card previews, and workspace analytics without parsing JSON on every list query.

## 6. Access Control: Server-Authoritative RBAC (`Owner` / `Editor` / `Viewer`) vs. Google Zanzibar-Style ReBAC

- **Decision**: Enforce explicit per-document roles (`owner` via `documents.owner_id`, plus `editor` and `viewer` via `document_shares`) in a single server-side policy boundary (`features/documents/permissions.ts`), rather than implementing a full Google Zanzibar-style Relationship-Based Access Control (ReBAC) relation-tuple graph.
- **Why**:
  - **Scope & Clarity**: Folders in this workspace serve as organizational tags (`folders` table, `ON DELETE SET NULL` so deleting a folder never deletes documents) rather than nested ACL boundaries. Moving a document into a folder should not silently grant or revoke collaborator access without dedicated folder-ACL management UI.
  - **Auditability**: Every `GET`, `PATCH`, `DELETE`, `POST /shares`, `DELETE /shares/[userId]`, and `GET /export` handler resolves `resolveDocumentAccess({ ownerId, userId, shareRole })` in O(1) and returns deterministic `403 Forbidden` errors when an `editor` attempts owner-only actions (rename, folder move, status change, share management, delete) or a `viewer` attempts edits.
- **Evolution Path to Google Zanzibar-Style ReBAC**:
  - If team-wide folder inheritance or org groups are added next, `resolveDocumentAccess` is the exact seam to replace with a Zanzibar tuple engine (`relation_tuples(object_type, object_id, relation, subject_type, subject_id, subject_relation)`):
    1. Direct tuples: `doc:<id>#owner@user:<uid>`, `doc:<id>#editor@user:<uid>`, `doc:<id>#viewer@user:<uid>`, `doc:<id>#parent@folder:<fid>`.
    2. Computed usersets & tuple-to-userset rewrite rules: `owner -> editor -> viewer`, plus `viewer/editor` inherited from `parent->viewer/editor` on `folder:<fid>` or group membership `group:<gid>#member`.
    3. Replace direct `documentShares` lookups inside `getAccessContext` and `listDocumentsForUser` with `check(subject, relation, object)` and `listAccessibleObjects(subject, relation)`.

## 7. Multi-Format Export & Inline Image Storage (Zero Paid Dependencies)

- **Decision**: Implement `.docx` (`docx` library), `.pdf` (`jspdf`), and `.md` (custom TipTap AST serializer) exports in `lib/exporters/document-export.ts` (`GET /api/v1/documents/[id]/export`), and store inline editor images (`PNG`, `JPG`, `WEBP`, `GIF`, max 3 MB) on local disk under `./data/uploads/` via `/api/v1/uploads/images`.
- **Why**:
  - Pure-JS generators require zero headless browser binaries (Chromium/Puppeteer), zero OS-level LibreOffice dependencies, and zero paid third-party conversion/storage SaaS (e.g., S3, Cloudinary).
  - Storing uploaded images on local disk with UUID filenames and regex allowlisting (`SAFE_FILENAME_RE`) keeps SQLite rows small, shares the single `/app/data` volume in Docker, and preserves embedded images in both `.docx` and `.pdf` exports.

## 8. Intentional Scope Cuts & Timebox Tradeoffs

| Feature Area | Chosen Depth | Deliberately Deferred (And Why) |
| :--- | :--- | :--- |
| **Editing & Sync** | TipTap v3 rich formatting, tables, images, 800ms debounced autosave, `⌘S` | Real-time CRDT/WebSocket multi-cursor editing (Yjs) — avoids WebSocket server state and conflict-resolution edge cases in a single-node demo |
| **Collaboration Feedback** | Per-document activity log (`created`, `edited`, `renamed`, `imported`, `shared`, `revoked`, `moved`) | Inline comments, suggestion mode, and full version snapshot history — keeps the paper canvas clean and focused on core drafting |
| **Access Control** | Server-enforced `Owner` / `Editor` / `Viewer` RBAC + Share modal + Account Switcher | Zanzibar-style ReBAC folder inheritance, OAuth/SSO, SMTP email invites — avoids hidden transitive permission surprises and external SMTP/OAuth config |
| **Fonts & Assets** | Self-hosted `@fontsource/outfit`, `@fontsource/source-sans-3`, `@fontsource/geist-mono` | External Google Fonts CDN requests — works offline and in restricted networks with zero external requests |

## 9. Infrastructure & Single-Node Container Deployment

- **Decision**: Ship a multi-stage `oven/bun:1` `Dockerfile` + `docker-compose.yml` mounting a persistent volume at `/app/data`, backed by `GET /api/v1/health` and `serverExternalPackages` in `next.config.ts`.
- **Why**: Because SQLite (`./data/ajaia.db`) and local image uploads (`./data/uploads`) live on the local filesystem, a single-container topology with a persistent `/app/data` volume is the right architectural match—delivering a reproducible, testable production build (`bun run build`) without forcing reviewers to configure external Postgres/Redis/S3 services.
