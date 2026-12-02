# Product Specification (`Product.md`)

## 1. Problem & Goal

Internal teams at Ajaia need a fast, low-friction way to draft specs, RFCs, meeting notes, and guidelines together without the weight of a full office suite. The goal of **Ajaia Docs** is to deliver a focused, joyful, end-to-end collaborative document workspace within a tight scope—prioritizing reliable rich-text editing, practical file onboarding, and unmistakable ownership/sharing semantics.

---

## 2. Target Personas & Seeded Workspace

| Persona | Role | Primary Jobs-to-be-Done |
| :--- | :--- | :--- |
| **Alice Chen** | Product Lead | Drafts product specs, imports meeting notes, shares drafts with Engineering & Design |
| **Bob Patel** | Staff Engineer | Imports `.md` RFCs, edits shared specs as an Editor, reads team docs |
| **Carol Rivera** | Design Lead | Authors design guidelines, reviews specs with Viewer access |

---

## 3. Core User Flows

### 1. Document Creation, Folders & Rich Editing
- **Create & Organize**: Click `New Doc` to start a draft, create custom colored folders from the sidebar (`New Folder`), filter by folder, and move owned documents between folders (`Move to folder` or editor folder selector).
- **Rename**: Owners edit the document title inline in the editor header or via the `Rename` action in the dashboard table.
- **Format & Embed**: Apply **Bold**, *Italic*, <u>Underline</u>, **Heading 1 / 2 / 3**, **Bulleted Lists**, **Numbered Lists**, **Hyperlinks**, **Tables** (with row/column management), and **Images** (upload PNG/JPG/WEBP/GIF up to 3 MB, drag-and-drop/paste, or URL).
- **Save, Reopen & Download**: Changes autosave after `800ms` (or immediately on `⌘S` / `Save`). Download any document as **`.docx`**, **`.pdf`**, or **`.md`** from the editor or dashboard.

### 2. File Upload & Import
- **Supported Types**: `.txt`, `.md`, and `.docx` up to **5 MB** (clearly communicated in the dropzone UI, sidebar info card, and `README.md`).
- **Workflow A — New Document from File**: Drag-and-drop or browse a file in `Import File`; the server parses and sanitizes it into a new editable document titled after the filename.
- **Workflow B — Insert into Existing Draft**: Owners and Editors can click `Insert file` in the editor toolbar to append parsed content from `.txt`, `.md`, or `.docx` directly into the open draft.

### 3. Sharing & Access Control
- **Clear Ownership**: Every document has a single `Owner`, displayed on cards, table rows, and the editor footer.
- **Grant / Modify / Revoke Access**: Owners open the `Share` modal to invite workspace users by email or quick-add pills as **Editor** (can edit content) or **Viewer** (read-only), update roles, or remove access.
- **Visible Distinction**: The dashboard separates **All**, **Owned by me**, and **Shared with me** via sidebar views and table tabs, with color-coded `Owner`, `Shared · Editor`, and `Shared · Viewer` badges.

---

## 4. Intentional Prioritization, Optional Stretch & Non-Goals

| Prioritized (Core + Stretch) | Deferred (Non-Goals for Timebox) |
| :--- | :--- |
| Structured TipTap rich-text persistence (tables, images, links) + 800ms autosave | Real-time multi-cursor CRDT/WebSocket sync (Yjs) |
| Server-enforced `Owner` / `Editor` / `Viewer` RBAC (role-based sharing stretch) | Organization-wide SSO / OAuth / Google Zanzibar ReBAC folder ACL inheritance |
| Multi-format import (`.txt`, `.md`, `.docx`) with XSS sanitization + inline image uploads | PDF/image OCR import, inline commenting/suggestion mode, or version history |
| Multi-format export (`.docx`, `.pdf`, `.md` stretch) | External cloud object storage or background print workers |
| Instant seeded demo account switching for reviewer verification | Email invitation delivery (SMTP) |
