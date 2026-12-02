# Ajaia Docs — Product Walkthrough Script

**Target Runtime:** ~3.5 minutes (live demo or Loom recording)  
**Audience:** Engineering/Product reviewers, stakeholders, and prospective users  
**Goal:** Demonstrate Ajaia Docs end-to-end—zero-friction workspace onboarding, structured rich-text authoring, `.txt`/`.md`/`.docx` import & `.docx`/`.pdf`/`.md` export, folder organization, and server-enforced `Owner` / `Editor` / `Viewer` permissions.

---

## Pre-Flight Checklist

1. Start the local server from the project root:
   ```bash
   bun install
   bun run dev
   ```
2. Open [http://localhost:3000](http://localhost:3000) in a clean browser window (`1440×900` recommended).
3. Keep two local test assets handy on your Desktop for drag-and-drop:
   - A sample Markdown or Word file (e.g., `release-notes.md` or `brief.docx`, under `5 MB`)
   - A sample image (`.png` / `.jpg` / `.webp` / `.gif`, under `3 MB`)
4. *(Optional clean-slate reset before recording)*: Stop the dev server and remove `./data/ajaia.db` if you want fresh seeded timestamps, then restart `bun run dev`.

---

## Scene 1: Landing & Instant Demo Onboarding (`0:00 – 0:30`)

### On Screen
- Start on `/` (**Ajaia Docs** overview page).
- Click **Launch Demo Workspace** to open `/login`.
- Briefly hover over the three seeded teammates:
  - **Alice Chen** — Product Lead (`alice@ajaia.dev`)
  - **Bob Patel** — Staff Engineer (`bob@ajaia.dev`)
  - **Carol Rivera** — Design Lead (`carol@ajaia.dev`)
- Click **Alice Chen** to enter `/documents`.

### Narration
> "Welcome to **Ajaia Docs**—a lightweight, collaborative document workspace inspired by Google Docs, built to make drafting specs, RFCs, and team notes fast without the weight of a full office suite.
>
> Everything runs locally with zero external services—local SQLite persistence, built-in rich-text editing, and instant demo accounts. Let's launch the demo workspace and sign in as **Alice Chen**, our Product Lead."

---

## Scene 2: Bento Dashboard, Folders & Quick Search (`0:30 – 1:10`)

### On Screen
- Pause on `/documents` to orient the viewer across the workspace:
  - **Top bar:** Search trigger (`Search docs or jump to...` / `⌘F`), **New Folder**, **Import File**, **New Doc**, and the **Account Switcher**.
  - **Recent Documents:** 4-card strip showing category badges, `Owner` vs. `Shared · Editor` / `Shared · Viewer` badges, and excerpts.
  - **All Documents table:** Switch tabs between **All**, **Owned by me**, and **Shared with me**.
  - **Right column:** **Activity Feed** and **Workspace Overview** donut chart (owned vs. shared vs. imported mix).
  - **Left sidebar:** Show the collapsible, badged sections (**Library**, **Folders**, **Active Collaborators**—each with count badges and bounded vertical scrolling with overflow indicators when lists grow), click a seeded folder (e.g., **Product**) to filter the dashboard, then click the `×` button on the active `Folder: Product` badge to clear the filter.
- Press `⌘F` / `⌘K` (or click the search bar) to open **Search documents**, type `RFC`, then press `Esc`.
- Click **New Folder**, enter `"Launch Prep"`, pick a color, and save.

### Narration
> "On the dashboard, Alice immediately sees **Recent Documents** at the top, followed by the full document table, a live **Activity Feed**, and a **Workspace Overview** breakdown.
>
> Notice how ownership is unmistakable everywhere—every card and row distinguishes **Owned by me** from **Shared with me** with clear `Owner`, `Editor`, and `Viewer` badges.
>
> In the sidebar, we can filter by colored folders or create a new custom folder like **Launch Prep**, and `⌘F` opens instant command search across all accessible documents."

---

## Scene 3: Rich-Text Authoring, Media & Autosave (`1:10 – 2:05`)

### On Screen
- Click **New Doc** in the top header to open `/documents/[id]`.
- Click the inline document title (`Untitled Document`) and rename it to `"Q1 Launch Readiness"`.
- Change the document folder dropdown to **Launch Prep** and status to **In Progress**.
- In the TipTap editor canvas:
  - Type a heading (`Heading 1` / `Heading 2`) and formatted paragraph using **Text size**, **Bold** (`⌘B`), *Italic* (`⌘I`), <u>Underline</u> (`⌘U`), and alignment/indentation controls.
  - Add a **Bulleted list** and a clickable **Hyperlink** (showing the inline link preview/edit popup).
  - Click the **Table** popover, pick a `3×3` grid, and populate two cells.
  - Drag and drop (or use the **Image** popover to upload) `.png`/`.jpg` images directly into the document (mentioning resize handles and smart multi-image side-by-side grouping).
  - Point out the header save badge transitioning from `Saving...` to `Saved` (and mention `⌘S` for immediate save) plus the live word count in the footer.

### Narration
> "Clicking **New Doc** drops us straight into the editor. Because Alice owns this draft, she can rename the title inline, assign it to our **Launch Prep** folder, and update its status to **In Progress**.
>
> The editor supports headings, font sizing, inline formatting, lists, hyperlinks, interactive tables with row and column controls, and inline image uploads via drag-and-drop, paste, or file picker.
>
> Every edit is automatically persisted after an 800-millisecond debounce—you can watch the status pill move from **Saving...** to **Saved**, or press `⌘S` anytime—while the footer tracks live word count and ownership."

---

## Scene 4: File Import & Multi-Format Export (`2:05 – 2:45`)

### On Screen
- **Insert into active draft:** In the editor toolbar, click **Insert file** on the right, drop a `.md` or `.docx` file (up to `5 MB`), and show the parsed, sanitized content appended cleanly into the open document.
- **Export:** Click **Download** in the editor header and point out the three export formats:
  - **Word Document (.docx)**
  - **PDF Document (.pdf)**
  - **Markdown (.md)**
- Click **Markdown (.md)** (or **Word Document (.docx)**) to trigger an immediate download.
- Navigate back to `/documents` via the **Home** breadcrumb, click **Import File**, and show the **Import File** dialog dropzone (`.txt`, `.md`, `.docx`, max `5 MB`) that converts a file into a standalone editable document.

### Narration
> "Teams often start specs in Markdown or Word. Right inside the editor toolbar, **Insert file** lets Owners and Editors pull `.txt`, `.md`, or `.docx` files—up to 5 megabytes—directly into an active draft, sanitized server-side against XSS.
>
> You can also import a file straight from the dashboard as its own document, and whenever you're ready to share outside the workspace, **Download** exports any document to **`.docx`**, **`.pdf`**, or **`.md`**."

---

## Scene 5: Sharing & Server-Enforced Permissions (`2:45 – 3:35`)

### On Screen
- Open **Q4 Collaborative Workspace Spec** (or stay on **Q1 Launch Readiness**).
- Click **Share** in the top-right header to open the **Share** modal:
  - Show inviting a teammate by email or quick-add pill with **Editor** or **Viewer** access (e.g., grant **Bob Patel** `Editor` and **Carol Rivera** `Viewer`, or inspect the pre-seeded shares on **Q4 Collaborative Workspace Spec**).
- Toggle the **Collaborators & Activity** inspector panel (panel icon on the far right of the editor header) to show **People with access** and **Document Activity**.
- Use the top-right **Account Switcher** (or sidebar **Active Collaborators** list) to switch to **Carol Rivera**:
  - Point out the amber **Read-only** banner: *"You have Viewer access. Ask the document owner for Editor access to make changes."*
  - Note that the editing toolbar and title input are locked, while **Download** remains available.
- Switch to **Bob Patel** via the **Account Switcher**:
  - Show that Bob has the full editing toolbar and **Insert file** enabled as an **Editor**, while owner-only controls—inline title rename, folder/status selectors, and share management—remain read-only and enforced by `403 Forbidden` checks on the server.

### Narration
> "Finally, let's look at access control. Opening **Share** lets an Owner invite teammates as **Editors** or **Viewers**, update roles, or revoke access—and the **Collaborators & Activity** inspector keeps permissions and recent edits visible right beside the page.
>
> Using the **Account Switcher**, let's step into **Carol Rivera's** shoes. Because she's a **Viewer**, Ajaia Docs locks the canvas into a clear read-only mode while still allowing exports.
>
> Switching to **Bob Patel**, who has **Editor** access, brings back the full formatting toolbar and file insertion—while owner-only actions like renaming, moving folders, deleting, or changing share permissions stay locked in both the UI and the backend API."

---

## Closing (`3:35 – 3:50`)

### On Screen
- Switch back to **Alice Chen** or return to `/documents` to end on the full dashboard view.

### Narration
> "That's **Ajaia Docs**: fast rich-text authoring, reliable `.txt`, `.md`, and `.docx` onboarding, multi-format exports, and unmistakable `Owner`, `Editor`, and `Viewer` boundaries—all running locally on Next.js, TipTap, Drizzle ORM, and SQLite. Thanks for watching!"

---

## Quick Reference: Key Routes & Shortcuts

| Item | Location / Shortcut |
| :--- | :--- |
| Overview / Landing | `/` |
| Demo Login | `/login` |
| Workspace Dashboard | `/documents` |
| Document Editor | `/documents/[id]` |
| Command Search | `⌘F` / `⌘K` (or header search bar) |
| Manual Save | `⌘S` / `Ctrl+S` (autosaves after `800ms`) |
| Supported Imports | `.txt`, `.md`, `.docx` (max `5 MB`) |
| Supported Image Uploads | `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` (max `3 MB`) |
| Supported Exports | `.docx`, `.pdf`, `.md` |

---

## Implementation Status & Honest Scope Assessment

### What Is Working
- **End-to-End Persistence & Auth Slice**: Local SQLite (`@libsql/client` + Drizzle ORM) with auto-initialized schema, idempotent seed data (`Alice`, `Bob`, `Carol`, 4 folders, 4 docs), signed HMAC-SHA256 HTTP-only session cookie (`ajaia_session`), route guard (`proxy.ts`), and instant Account Switcher.
- **Rich-Text Editor (`TipTap v3`)**: H1–H3 headings, font-size presets (`font-size-extension.ts`), bold/italic/underline, alignment & indentation (`align-indent-extension.ts`), bulleted/numbered lists, inline link popup (`editor-link-popup.tsx`), interactive tables (11×5 grid picker + row/column add/delete), resizable images & smart multi-image layouts (`image-group-extension.ts`), undo/redo, `800ms` debounced autosave, `⌘S` manual save, and live word count.
- **File Import & Multi-Format Export**: Server-validated `.txt`, `.md`, and `.docx` imports (<= `5 MB`) via `marked` / `mammoth` + `sanitize-html` XSS stripping (create new doc or insert into active draft), local disk image uploads (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` <= `3 MB`), and `.docx` / `.pdf` / `.md` exports (`lib/exporters/document-export.ts`).
- **Workspace Organization & Server-Enforced Permissions**: Collapsible, badged, bounded-scroll sidebar sections (`Library`, `Folders`, `Active Collaborators`), custom colored folders with `ON DELETE SET NULL` unfiling, `⌘F` / `⌘K` command search, activity log, and server-enforced `Owner` / `Editor` / `Viewer` access checks (`403 Forbidden` on unauthorized mutations).
- **Build & Test Discipline**: `19` passing tests across `5` files (`bun test`), clean `tsc --noEmit`, `eslint .`, `next build`, and single-node `Dockerfile` + `docker-compose.yml` with `GET /api/v1/health`.

### What Is Incomplete or Partial
- **Real-Time Multi-User Editing & Concurrency Control**: Edits persist via `800ms` debounced `PATCH` requests (last-write-wins). There is no WebSocket/CRDT live cursor sync (`Yjs`), no live presence heartbeat, and no optimistic concurrency (`version` / `ETag`) check to warn if two tabs/collaborators overwrite each other.
- **Role-Based Sharing & Folder Access Scope**: Sharing is flat per-document RBAC (`Owner` / `Editor` / `Viewer` in `document_shares`), not Google Zanzibar-style ReBAC (`relation_tuples`) with transitive folder inheritance. Workspace `folders` are currently shared globally across workspace members (any signed-in user sees folder names and can file owned docs into them, though document access itself remains strictly gated).
- **Comments, Suggestions & Version History**: There is an audit activity feed (`created`, `edited`, `renamed`, `imported`, `shared`, `revoked`, `moved`), but no inline comments, suggestion/track-changes mode, or document version snapshots/restore.
- **PDF / DOCX Export Fidelity Edge Cases**: `.pdf` export (`jspdf`) renders structured headings, paragraphs, alignment/indent, tables, and local PNG/JPG images cleanly, but does not fetch remote `https://` image URLs or animate/embed `.gif`/`.webp` images into PDFs (those fall back to `[Image: alt]` captions).
- **Auth & Verification Gaps**: Auth is intentionally demo-oriented (passwordless user switcher + custom email creation, no OAuth/Passkeys or SMTP invite emails). Automated tests cover permissions, services, parsers, exporters, and editor layout logic, but there is no headless Playwright browser E2E test suite yet.

### What I Would Build Next With Another 2–4 Hours
1. **Optimistic Concurrency & Conflict Handling (~45–60 min)**: Add a `version` integer column on `documents`, return `409 Conflict` when a stale client `PATCH` collides with a newer save (e.g., two collaborators editing via the Account Switcher), and show a reload/merge prompt in the editor header.
2. **Document Version History Snapshots (~60–90 min)**: Add a `document_versions` table capturing periodic or manual checkpoints (`Save snapshot`), plus a read-only diff/restore tab inside the right **Collaborators & Activity** inspector.
3. **Zanzibar-Style ReBAC Folder Inheritance (~60 min)**: Replace direct `document_shares` lookups in `resolveDocumentAccess` with a lightweight `relation_tuples` model (`doc#parent@folder`, `folder#editor@user`) and `check(subject, relation, object)` evaluator so sharing a folder optionally grants Viewer/Editor access to docs inside it.
4. **Browser E2E Smoke Suite (~30–45 min)**: Add a Playwright smoke test verifying the full critical path in a real browser (login → create/edit/autosave → share as Viewer/Editor → verify `403`/read-only enforcement → `.md`/`.docx` import & export).
