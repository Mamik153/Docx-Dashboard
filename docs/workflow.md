# AI-Native Workflow Note (`workflow.md`)

## 1. AI Tools Used

- **Antigravity (Google DeepMind agentic IDE)** running in `/plan` -> execution mode to architect the application, scaffold BFF endpoints, author React/TipTap components, write unit/integration tests, and run verification commands.

---

## 2. Where AI Materially Sped Up Work

- **Full-Stack Boilerplate & Schema Alignment**: Rapidly generated the Drizzle ORM schema, Zod validation schemas, BFF API route handlers (`app/api/v1/**`), and typed service functions from a single shared domain model in `types/index.ts`.
- **UI Composition with `@base-ui/react` & `shadcn/ui`**: Translated the visual reference layouts into a cohesive Bento dashboard (`Sidebar`, `Table`, `Tabs`, `ChartContainer`, `CommandDialog`, `Breadcrumb`) using the project's exact `base-maia` tokens and CSS logical properties (`--rtl`), then refactored large views into modular `dashboard/`, `editor/`, and `sidebar/` subcomponents with a dedicated `dashboardReducer`.
- **Document Import/Export Pipeline & Tests**: Built the `.txt` / `.md` / `.docx` parsing + `sanitize-html` pipeline, `.docx` / `.pdf` / `.md` exporters, folder organization, and automated test suites against isolated in-memory SQLite databases.

---

## 3. What AI-Generated Output Was Changed or Rejected

1. **Rejected `bun:sqlite` in Next.js Runtime**:
   - Initial instinct was `bun:sqlite` for zero-dependency SQLite. Changed to `@libsql/client` + `serverExternalPackages` in `next.config.ts` so Next.js 16 Turbopack builds and Node/Bun runtimes work reliably without builtin module resolution errors.
2. **Adjusted TipTap v3 Extension Setup**:
   - Caught by inspecting `node_modules/@tiptap/starter-kit/dist/index.d.ts` that TipTap v3 `StarterKit` already bundles `Underline` and `Link`. Removed the redundant standalone `@tiptap/extension-underline` registration in `tiptap-editor.tsx` to prevent duplicate extension warnings.
3. **Replaced Radix `asChild` with Base UI `render` Props**:
   - The `shadcn init` preset generated `base-maia` (`@base-ui/react`) components instead of Radix UI. Audited the generated `components/ui/*` files (`button.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `sidebar.tsx`, `tooltip.tsx`) and adapted all triggers to use `render={<Link ... />}` / `render={<Button ... />}`.
4. **Verified Hugeicons Exports Instead of Guessing**:
   - Inspected `@hugeicons/core-free-icons/dist/types/index.d.ts` directly before writing UI files so every imported icon symbol (`TextBoldIcon`, `LeftToRightListBulletIcon`, `FileImportIcon`, etc.) compiled cleanly on the first pass.
5. **Decomposed Monolithic Views & Audited Docs vs. Rubric**:
   - Split oversized client components (`dashboard-view.tsx`, `document-editor-view.tsx`, `tiptap-editor.tsx`, `workspace-sidebar.tsx`) into single-purpose modules, and audited every documentation file against actual code and evaluation criteria (including scope cuts and RBAC vs. Zanzibar ReBAC tradeoffs).

---

## 4. Verification Process

- **Automated Checks (`bun test`, `bun run typecheck`, `bun run lint`, `bun run build`)**:
  - `tests/permissions.test.ts`: RBAC permission matrix (`owner`, `editor`, `viewer`, unauthorized).
  - `tests/file-import.test.ts`: `.txt`, `.md`, and `.docx` (ZIP/OOXML fixture via `jszip`, resolved transitively via `docx`/`mammoth` in `bun.lock`) parsing, XSS `<script>`/`javascript:` stripping, image/table/link preservation, unsupported extension rejection, and 5 MB limit enforcement.
  - `tests/documents-service.test.ts`: Full service persistence & sharing flows against isolated SQLite databases (create, edit, autosave update, viewer `403` enforcement, role upgrade, revocation, deletion).
  - `tests/folders-and-export.test.ts`: Custom folder creation, duplicate name rejection, owner-only folder move, `ON DELETE SET NULL` unfiling on folder deletion, and `.md`, `.docx` (with `mammoth` round-trip), and `.pdf` export verification.
- **End-to-End Runtime Verification**:
  - Verified TypeScript (`tsc --noEmit`), ESLint (`eslint .`), and Next.js 16 Turbopack production build (`next build`) after final edits.
