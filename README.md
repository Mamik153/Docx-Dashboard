# Ajaia Docs

A lightweight collaborative document editor inspired by Google Docs, built with **Next.js 16 (App Router + BFF)**, **shadcn/ui (`base-maia` + `@base-ui/react`)**, **TipTap**, **Drizzle ORM**, and **local SQLite (`@libsql/client`)**.

Everything runs locally with **zero paid dependencies or external services**—local SQLite persistence, local disk image storage, bundled `@fontsource` typography, and open-source parsers/exporters.

---

## Core Capabilities

- **Document Creation, Rich-Text Editing & Folders**:
  - Create blank drafts, rename documents inline (owner-only), organize into custom colored folders, and move owned documents between folders.
  - Edit with **Bold**, *Italic*, <u>Underline</u>, **H1–H3** headings, bulleted/numbered lists, **hyperlinks**, **tables** (11×5 grid picker + add/delete rows & columns), **images** (upload PNG/JPG/WEBP/GIF up to 3 MB, drag-and-drop, paste, or URL), and undo/redo.
  - Debounced autosave (`800ms`) plus manual save (`⌘S` / `Ctrl+S`), live word count, and save status indicator (`Saved`, `Saving...`, `Unsaved`, `Save failed`).
- **File Upload & Export**:
  - **Import**: Upload **`.txt`**, **`.md`**, or **`.docx`** files (**5 MB maximum**) as a new editable document or insert directly into an active draft.
  - **Download / Export**: Download any accessible document as **`.docx`**, **`.pdf`**, or **`.md`** directly from the editor or dashboard.
  - Unsupported file extensions and empty/oversized files are rejected on both client and server with clear validation errors. Uploaded `.md` and `.docx` HTML is sanitized server-side with `sanitize-html`.
- **Sharing & Permissions**:
  - Explicit **Owner**, **Editor**, and **Viewer** roles enforced in both UI and BFF routes (`403 Forbidden` on unauthorized mutations).
  - Visible separation on the dashboard between **Owned by me** and **Shared with me** documents, plus collaborator avatar stacks and a **Share** modal.
  - Built-in **Demo Account Switcher** with 3 seeded accounts so reviewers can test sharing behavior immediately.
- **Persistence**:
  - Local SQLite database (`./data/ajaia.db`) with automatic schema initialization and idempotent seed data on first boot, plus local image uploads in `./data/uploads/`.

---

## Intentional Scope & Tradeoffs

Ajaia Docs intentionally prioritizes **depth in core authoring, file onboarding/export, and server-enforced access control** over shallow coverage of every Google Docs feature:

- **Included (Deep Slice)**: Deterministic ProseMirror editing (`contentJson` + sanitized `contentHtml` + `contentText`), XSS-hardened `.txt`/`.md`/`.docx` import (new doc + insert-into-draft), `.docx`/`.pdf`/`.md` export, colored folders, server-authoritative `Owner` / `Editor` / `Viewer` permissions, activity log, and zero-config SQLite persistence.
- **Included Optional Stretch**:
  - **Export to `.pdf` and `.md`** (plus `.docx` round-trip export) via pure-JS `jspdf`, `docx`, and a custom TipTap-to-Markdown serializer.
  - **Role-based sharing permissions beyond binary access** (`Owner` vs `Editor` vs `Viewer`, e.g., Editors can edit body and insert files but receive `403 Forbidden` on rename, move, status change, share management, or delete).
- **Deliberately Deferred**:
  - **Real-time CRDT / WebSocket multi-cursor sync** (Yjs) — replaced by deterministic `800ms` debounced autosave so persistence and permissions stay simple and reliable.
  - **Inline comments, suggestion mode & version history** — omitted to keep the editor canvas focused and avoid schema/UI bloat.
  - **Google Zanzibar-style ReBAC tuple graph & folder ACL inheritance** — direct per-document `Owner`/`Editor`/`Viewer` RBAC was chosen for transparent, predictable sharing; see [docs/Decisions.md](./docs/Decisions.md) for the exact Zanzibar ReBAC mapping if folder-level inheritance is added later.
  - **External OAuth/SSO & SMTP email invites** — replaced by signed HTTP-only demo session cookies (`ajaia_session`) + instant Account Switcher for zero-setup reviewer testing.

---

## Quick Start (Local)

### Prerequisites

- [Bun](https://bun.sh/) `>= 1.2`

### Install & Run

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Launch Demo Workspace** (or visit `/login`).

### Seeded Demo Accounts

| Name | Email | Role | Pre-seeded Access |
| :--- | :--- | :--- | :--- |
| **Alice Chen** | `alice@ajaia.dev` | Product Lead | Owns 2 docs; Editor on Carol's guide; Viewer on Bob's RFC |
| **Bob Patel** | `bob@ajaia.dev` | Staff Engineer | Owns 1 doc (`architecture-rfc.md`); Editor on Alice's Q4 Spec |
| **Carol Rivera** | `carol@ajaia.dev` | Design Lead | Owns 1 doc; Viewer on Alice's Q4 Spec |

Use the **Account Switcher** in the top-right header or the **Active Collaborators** list in the sidebar to switch users at any time and verify owner/editor/viewer permissions.

---

## Supported File Upload Formats

| Format | Parser | Limit | Behavior |
| :--- | :--- | :--- | :--- |
| `.txt` | Plain-text paragraph & line-break normalizer | 5 MB | Escapes HTML entities, splits paragraphs on blank lines |
| `.md` | `marked` (GFM enabled) + `sanitize-html` | 5 MB | Preserves headings, bold, italic, lists, blockquotes, code |
| `.docx` | `mammoth` + `sanitize-html` | 5 MB | Preserves headings, bold, italic, underline, lists |

Other file formats (e.g., `.pdf`, `.exe`, or binary images) sent to the **document importer** (`POST /api/v1/documents/import`) are intentionally rejected with a `400 VALIDATION_ERROR` response. Inline editor images (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` up to `3 MB`) are uploaded separately via `POST /api/v1/uploads/images`.

---

## Verification & Automated Tests

```bash
# Run unit & service integration tests (uses isolated in-memory SQLite)
bun test
# or: bun run test

# Type-check, lint, and build production bundle
bun run typecheck
bun run lint
bun run build
```

---

## Container Deployment (Single-Node + Persistent SQLite)

Because persistence uses local SQLite (`./data/ajaia.db`) and local uploaded image assets (`./data/uploads`), the recommended deployment path is a single-container host with a persistent volume mounted at `/app/data` (e.g., **Railway**, **Fly.io**, **Render**, or Docker):

```bash
docker compose up --build -d
```

- Health check endpoint: `GET /api/v1/health` (verifies DB connectivity with `SELECT 1`)
- Environment variables:
  - `DATABASE_URL` (default: `file:./data/ajaia.db`)
  - `AUTH_SECRET` (recommended in production for HMAC-SHA256 session cookies)

---

## Documentation Index

- [DESIGN.md](./DESIGN.md) — Visual design system, `shadcn/ui` preset, Bento dashboard layout, RTL & pointer conventions
- [docs/Product.md](./docs/Product.md) — Product goals, personas, prioritized scope, and user workflows
- [docs/Architecture.md](./docs/Architecture.md) — BFF architecture, SQLite schema, RBAC model, ReBAC evolution path, and trade-offs
- [docs/Decisions.md](./docs/Decisions.md) — Engineering & product decision log (including scope cuts & RBAC vs. Zanzibar ReBAC)
- [docs/workflow.md](./docs/workflow.md) — AI-native development workflow and verification note
