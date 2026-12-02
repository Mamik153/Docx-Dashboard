# Design System & UI Specification (`DESIGN.md`)

## 1. Foundation & Preset

Ajaia Docs is initialized with the `shadcn/ui` **`base-maia`** style (`--preset b311mqCulU --template next --rtl --pointer`):

- **Primitive Engine**: `@base-ui/react` (using Base UI's `render` composition pattern instead of Radix `asChild`).
- **Component Policy**: All UI chrome, navigation, data tables, charts, dialogs, menus, badges, and toolbars are built exclusively with `shadcn/ui` components under `components/ui/`.
- **Iconography**: `@hugeicons/react` + `@hugeicons/core-free-icons`.
- **Typography** (`app/layout.tsx`):
  - **Display / Headings (`--font-heading`)**: `Outfit` (friendly geometric clarity for greetings, page titles, and document `H1–H3` headings).
  - **Body / UI (`--font-sans`)**: `Source Sans 3` (clean legibility for long-form writing and dense metadata tables).
  - **Monospace (`--font-mono`)**: `Geist Mono` (keyboard shortcuts like `⌘F`, inline code, and filenames).

---

## 2. Color & Surface Tokens

Defined in `app/globals.css` using OKLCH CSS variables:

- **Workspace Backdrop**: Subtle tinted canvas (`bg-muted/30` / `bg-sidebar`) framing elevated white rounded surfaces (`rounded-3xl`, hairline `border`, soft `shadow-xs`).
- **Primary Brand Accent**: Crisp indigo-violet (`--primary: oklch(0.457 0.24 277.023)`, `--sidebar-primary: oklch(0.511 0.262 276.966)`), used for primary CTAs (`New Doc`, `Share`), active sidebar states, and chart highlights.
- **Semantic Role Badges**:
  - `Owner`: Indigo tint (`bg-primary/10 text-primary`)
  - `Shared · Editor`: Emerald tint (`bg-emerald-500/10 text-emerald-700`)
  - `Shared · Viewer`: Amber tint (`bg-amber-500/10 text-amber-700`)
- **Category Pills**:
  - `Product` (Indigo), `Engineering` (Sky), `Design` (Emerald), `Operations` (Amber).

---

## 3. Layout Architecture

### A. Fun Bento Dashboard (`/documents`)

1. **Dual-Function Left Sidebar (`WorkspaceSidebar`)**:
   - Workspace brand switcher (`Ajaia Workspace`), quick `New Doc` + `Import` controls.
   - **Collapsible, Bounded-Scroll Sections (`CollapsibleSidebarSection`)**: Each sidebar group (`Library`, `Folders`, `Active Collaborators`) can be collapsed/expanded via a chevron toggle, displays a section `Badge` with its total count, caps overflow height (~4 visible items) with vertical scrolling, and surfaces a bottom gradient fade + `+N more · Scroll` / `Show all` cue whenever items overflow. (A persistent secondary sidebar was intentionally avoided after UX validation so it does not duplicate the expanded navigation or squeeze the centered paper canvas alongside the right inspector.)
   - **Library Views**: `All Documents`, `Owned by me`, `Shared with me` with colored dot indicators and live counts.
   - **Folders Tree (`SidebarFoldersGroup`)**: Expandable workspace folders with color dots, live document counts, `New Folder` modal trigger, creator-only custom folder delete button, and scrollable nested document links with overlapping collaborator avatar stacks.
   - **Active Collaborators**: Team roster with online dots—clicking a teammate lets reviewers instantly switch accounts to demonstrate sharing.
2. **Sticky Top Header**:
   - Sidebar collapse toggle, interactive `⌘F` / `⌘K` `CommandDialog` search bar, `New Folder`, `Import File`, `New Doc`, and `UserSwitcher`.
3. **Greeting & Recent Documents Strip**:
   - Personalized greeting (`Good morning, <FirstName>!`) and 4 preview cards displaying miniature document excerpts, category/role badges, owner avatars, and relative timestamps.
4. **Main Bento Grid**:
   - **Left Column (`All Documents` Card)**: `Tabs` (`All`, `Owned by me`, `Shared with me`), instant filter input, and interactive `Table` (`Name`, `Owner`, `Updated`, `Collaborators`, `Access`, `Actions` including `Download` `.docx`/`.pdf`/`.md`, `Move to folder`, `Rename`, `Delete`).
   - **Right Insights Column**:
     - **Activity Feed Card**: Chronological log of creations, edits, imports, moves, and shares.
     - **Workspace Overview Card**: Semi-circular `recharts` gauge via shadcn `ChartContainer` visualizing owned vs. shared vs. imported document distribution.

### B. Paper-Canvas Document Editor (`/documents/[id]`)

1. **Top Navigation Bar**: `Breadcrumb` (`Home > Folder / Owned / Shared > Title`), live save status `Badge`, `Save` trigger, `Download` menu (`.docx`, `.pdf`, `.md`), overlapping collaborator `AvatarGroup`, `Share` dialog trigger, right-panel toggle, and `UserSwitcher`.
2. **Centered Paper Card (`max-w-6xl` split)**:
   - Role badge, owner-editable folder & status `Select` controls, inline `Outfit` display title (editable for Owners; locked for Editors/Viewers).
   - Sticky shadcn formatting toolbar (`Select` for Normal/H1–H3, `Toggle` buttons with `Tooltip` for Bold, Italic, Underline, Bullet List, Numbered List, Hyperlink popover, Image upload/URL popover, Google Docs-style 11×5 Table grid picker + row/column controls, Clear Formatting, Undo/Redo, plus `Insert file`).
   - Read-only banner for `Viewer` role.
   - Footer bar showing document owner on the start side and word count + last updated time on the end side.
3. **Collapsible Right Inspector (`Collaborators & Activity`)**:
   - Shows people with access, quick `Manage` link for Owners, and scrollable per-document activity history.

---

## 4. RTL & Pointer Ergonomics

- **CSS Logical Properties**: All custom layouts use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, and `text-start` / `text-end` (plus `padding-inline-start` / `border-inline-start` in `.ajaia-editor`) so the UI mirrors cleanly when `dir="rtl"` is active.
- **Pointer & Keyboard Accessibility**:
  - Enabled `--pointer` cursor rules on interactive buttons and role controls (`globals.css`).
  - Full keyboard shortcuts (`⌘K` / `⌘F` search palette, `⌘S` manual save, `⌘B`/`⌘I`/`⌘U` formatting, `d` theme toggle safely ignored inside editable inputs/TipTap).
- **Subtle Motion**:
  - Staggered `300ms` entrance (`ajaia-fade-up`) across dashboard Bento cards, paper editor surface, and landing/login cards.
  - Smooth `300ms cubic-bezier(0.22, 1, 0.36, 1)` ease-in and ease-out transitions on both the collapsible left `Sidebar` and the right **Collaborators & Activity** inspector panel.
  - Animated row fade/slide on document deletion, tactile button press states (`active:scale-95`), and Recharts arc sweep animation on mount.
  - Respects `@media (prefers-reduced-motion: reduce)` by disabling entrance keyframes.
