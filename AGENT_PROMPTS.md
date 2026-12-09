# Agent prompt pack: Cockpit design migration

How to use this file:
- One prompt = one agent session = one pull request. Commit between sessions. Review the diff at the end of every stage before starting the next.
- Always paste the Shared context first, then one stage prompt.
- All commands run from `Frontend/`. The design guard reads `src/design/migrated.txt`.
- Stages 0 to 3 are sequential. Stage 4 modules can run in parallel once Stage 3 is merged, but start with the pilot.

| Stage | Prompt | Effort | Difficulty |
|---|---|---|---|
| 0 | Safety net | about half a day | Easy |
| 1 | Tokens | about 1 day | Easy |
| 2 | Primitives | 1 to 2 days | Medium |
| 3 | Shell and router | 1 to 2 days | Hard |
| 4 | Modules | about 1 session each, plus review | Medium, repetitive |
| 5 | Ratchet | about half a day | Easy |

Files from this pack and where they go:

| File | Destination |
|---|---|
| `tokens.css` | `Frontend/src/design/tokens.css` |
| `scripts/design-guard.mjs` | `Frontend/scripts/design-guard.mjs` |
| `DESIGN_LANGUAGE.md` | repo root |
| `AGENTS.md` | repo root (copy to `CLAUDE.md` or `.cursor/rules` if your tool reads those) |
| `AGENT_PROMPTS.md` | `docs/design-migration/` |

---

## Shared context (paste at the top of every session)

```
You are working in the KSPGCockpit monorepo. The only frontend is Frontend/ (React 19, Vite 6,
Tailwind CSS 4, TypeScript, lucide-react, recharts). Django backends live in separate folders and
must never be touched. DWM is Frontend/src/dwm.

We are replacing an ad-hoc, AI-generated look with a human-centric ERP design language.
Read DESIGN_LANGUAGE.md (repo root) and AGENTS.md first. The values live in
Frontend/src/design/tokens.css.

Hard rules for every task:
- Do not change behavior, API calls, routes' meaning, state logic, RBAC or data. Restyle and
  restructure only. If you find a bug, write it in your final report and leave it.
- Keep the code simple and readable. No new dependencies unless the prompt says so. No new
  abstractions beyond what the prompt asks for.
- Work in small commits with clear messages.
- Before finishing run `npm run lint` and `npm run build` from Frontend/. Report the result of both.
- Finish with a short report: what changed, what you did not touch, anything surprising.
```

---

## Stage 0: Safety net

```
Goal: make the repo safe to change, and remove dead frontend copies.

1. Record the baseline. Run `npm ci`, `npm run lint` and `npm run build` in Frontend/ and note
   whether each passes BEFORE any change. Do not fix unrelated failures.

2. Dead frontend copies. The folders Ford/, Safety/, Checklist-main/ and SFC-Final/ at the repo
   root contain old standalone frontends. All real frontend code is in Frontend/. Find every
   frontend-only file in those folders (src/, index.html, vite config, package.json, package-lock,
   bun.lock, public/, server.ts, metadata.json, Dockerfile and nginx files that only serve the
   frontend). Also check the loose root files PpsrDashboard.tsx and updatedfiles/*.tsx.
   First, grep Frontend/ to prove nothing imports from any of them.
   DO NOT delete anything that is a backend (Ford/backend, Safety/backend, Checklist-main/backend,
   SFC-Final/Backend and everything under Backend/ and MPS/). SFC-Final/Backend contains the
   redflag app that exists nowhere else.
   Produce a list of what you would delete and STOP for my approval before deleting.

3. Guard script. Add Frontend/scripts/design-guard.mjs (provided in the design pack, copy it
   unchanged). Add these scripts to Frontend/package.json:
     "guard": "node scripts/design-guard.mjs",
     "guard:report": "node scripts/design-guard.mjs --report",
     "lint": "tsc --noEmit && node scripts/design-guard.mjs"
   Create Frontend/src/design/migrated.txt containing only a comment line:
     # folders under src/ that must follow the design rules, one per line
   Run `npm run guard:report` and save the output to docs/design-migration/baseline.txt.

Acceptance: lint and build results are the same as the baseline, baseline.txt exists, the delete
list is waiting for my approval.
```

---

## Stage 1: Tokens

```
Goal: install the design tokens so the whole app shifts to the new look without editing screens.

1. Copy tokens.css (design pack) to Frontend/src/design/tokens.css, unchanged.
2. In Frontend/src/index.css: remove the Google Fonts @import and the old @theme block. The top of
   the file becomes:
     @import "tailwindcss";
     @import "./design/tokens.css";
   Keep the existing @media print block exactly as it is.
3. Fonts. The stack falls back to Segoe UI, so this step is optional. If I approve one small
   dependency for self-hosted fonts: `npm i @fontsource/ibm-plex-sans @fontsource/ibm-plex-mono`
   and import weights 400, 500, 600 (sans) and 400, 500 (mono) in src/main.tsx. Do not load fonts
   from Google; the app runs on a factory network.
4. Tiny text codemod: replace text-[9px], text-[10px] and text-[11px] with text-xs across
   src/**/*.tsx (a safe find and replace). Do not touch anything else.
5. Check by eye. Start the dev server and take before and after screenshots of: login, landing,
   the Kaizen list, the PPSR dashboard, a Red Flag sheet, MPS Monday review, the Ford scanner
   terminal. Put them in docs/design-migration/stage1/. List any screen where text now overflows
   or a layout breaks; fix only overflow caused by the 12px minimum.

Do not edit any other file. Do not remove the "Legacy bridge" block in tokens.css.

Acceptance: build passes, every screenshot pair exists, the app visibly uses the new palette,
radius and font, with no screen logic changed.
```

---

## Stage 2: Primitives

```
Goal: build the shared UI primitives in Frontend/src/ui/ and a dev-only page to look at them.

Rules: plain React 19 + Tailwind classes using tokens only. Native elements wherever possible
(<button>, <dialog>, <table>). Pass `ref` as a normal prop. Each file under about 60 lines. No new
dependencies. Add Frontend/src/lib/cx.ts: export const cx = (...c: any[]) => c.filter(Boolean).join(' ').
Export everything from src/ui/index.ts. Visual rules are in DESIGN_LANGUAGE.md section 5.
Heights come from var(--control-h) and var(--row-h), so data-density works.

Components and props:
- Button: variant 'primary'|'secondary'|'ghost'|'danger' (default secondary), size 'md'|'sm',
  loading?: boolean (spinner, disabled), icon?: LucideIcon (leading), plus native button props.
- Field.tsx exports Field, Input, Select, Textarea, Checkbox.
  Field props: label, hint?, error?, required?, children. Input/Select/Textarea take native props
  and set aria-invalid and aria-describedby when wrapped in a Field with an error.
- Card: padding 'none'|'md' (default md), stripe?: 'ok'|'warn'|'danger'|'brand'. The stripe is a
  4px left edge drawn with a relative + overflow-hidden parent and a before: pseudo-element, so the
  8px corners stay clean.
- Badge: tone 'neutral'|'info'|'ok'|'warn'|'danger', dot?: boolean.
- Table.tsx exports Table, Th, Tr, Td, TableEmpty. Sticky header on bg-sunken, row dividers,
  hover:bg-sunken. Tr takes status?: 'ok'|'warn'|'danger' (Andon stripe). Td takes numeric?: boolean
  (right aligned, tabular-nums).
- Dialog: open, onClose, title, size 'sm'|'md'|'lg', footer?: ReactNode. Uses <dialog> with
  showModal() and closes on Esc and backdrop click.
- Tabs: tabs: {id, label, count?}[], value, onChange. Underline style.
- PageHeader: title, description?, actions?, back?: {label, href}.
- Stat: label, value, tone?: 'neutral'|'ok'|'warn'|'danger', hint?.
- Banner: tone 'info'|'ok'|'warn'|'danger', title?, children, action?.
- Toast.tsx exports ToastProvider, useToast() returning toast(message, tone?). Messages are past
  tense. Auto-dismiss after 4 seconds. Region has aria-live="polite".
- EmptyState: title, body?, action?.
- Skeleton and Spinner in one file. These two may animate.

Kitchen sink: create src/ui/Kitchen.tsx showing every component in every variant and in all three
densities. In src/main.tsx render it when import.meta.env.DEV and location.hash === '#ui-kitchen'.

Add `ui` to src/design/migrated.txt. `npm run lint` must pass for src/ui.

Acceptance: kitchen sink looks consistent in all three densities; keyboard works on Button, Tabs
and Dialog; no raw palette class or hex anywhere in src/ui; screenshots saved to
docs/design-migration/stage2/.
```

---

## Stage 3: Shell and router

```
Goal: replace the useState navigation with real URLs and a shared page frame, keeping behavior.

Context: src/main.tsx switches top-level views with useState (landing, sfc, dwm, checklist, mps,
ford, superadmin). src/App.tsx (about 2,000 lines) switches SFC modules with useState
(global-dashboard, kaizen, redflag, fives, safety, ppsr, cft-awards), keeps tabs and "initial
action" state, and applies RBAC from src/shared/utils/rbac.ts and auth.ts.

Do this in three separate commits, each with the app fully working:

A. Router, no visual change.
   - `npm i react-router`. Use createHashRouter so no IIS rewrite rule is needed.
   - Create src/shell/routes.tsx. Routes: / (landing), /sfc/:module/:tab?, /dwm, /checklist,
     /mps, /ford, /admin, /login. Lazy-load each module with React.lazy and Suspense.
   - Route guard: a component that calls hasModuleAccess and shows the existing AccessDeniedModal
     exactly as today, then redirects to /.
   - The "initial action" setters (setInitialRedFlagAction, setInitialPpsrAction and so on) become
     URL search params, for example /sfc/redflag?action=new. Same behavior, shareable link.
   - Delete the now-unused navigation state from main.tsx and App.tsx. Do not change what any
     module renders.

B. AppShell.
   - Create src/shell/AppShell.tsx: 48px top bar (product name, current module name, user menu,
     persona switcher if it exists today) and a 232px left nav that collapses to 56px, selected
     item bg-brand-tint text-brand-ink. Rebuild Sidebar and Header on the ui/ primitives and
     derive the active item from the URL, so Sidebar props drop from about 20 to a handful.
   - Preserve role-based menu visibility and the open-red-flags count badge.

C. PageHeader.
   - Add PageHeader to each top-level screen of each module (title, one-line description,
     actions). Do not restyle module internals yet; that is Stage 4.

Move src/shared/utils/{auth,rbac,pdfExporter}.ts to src/lib/ and fix imports. Add `shell` to
migrated.txt.

Regression checklist (run it by hand and report each line): log in; landing shows only modules
the role may open; open every module; role without access sees the denied dialog; browser back
and forward work; refresh on a deep link keeps the same screen; /sfc/redflag?action=new opens the
new red flag form; logout returns to login; presentation modes still open.

Acceptance: checklist passes, build passes, bundle is split per module, App.tsx is under 300 lines.
```

---

## Stage 4: Modules

### Module prompt template

```
Goal: migrate the module at src/<FOLDER> to the design language. Follow DESIGN_LANGUAGE.md.

Do this in separate commits, in order:

1. Split. Any file over about 500 lines is split into components by visual section (header,
   filters, table, form sections, dialogs), no behavior change, no restyling. Keep props simple.
2. Move. `git mv` the folder to src/modules/<name>/ and fix imports. Add routes.tsx if the module
   has sub-screens. The module may import only from src/ui, src/lib and its own folder.
3. Reskin.
   - Replace every hand-styled button, input, select, textarea, checkbox, table, badge, dialog,
     tab strip, banner and empty state with the ui/ primitive.
   - Remove glow blobs, gradients, blur, glass, hover lift, entrance animation, pulsing decoration.
   - Colors by meaning: status becomes ok / warn / danger tokens, selection and links become brand,
     everything else is surface, sunken, line, ink. Do not use color to tell modules or sections apart.
   - Add the Andon stripe to rows and cards that show a status needing attention.
   - Text: nothing under text-xs, no ALL CAPS, no tracked labels, weights 400 to 600, font-code only
     for IDs and part numbers.
   - Remove sparkle, wand, bot and brain icons; use a plain icon or none.
   - Charts and SVG diagrams: colors from var(--color-...) tokens, at most 4 series.
   - Copy: sentence case; buttons are verb phrases; errors say what is wrong and how to fix it;
     empty states point to the next action.
   - Set data-density on the screen root where the notes below say so.
4. Guard. Add the new folder to src/design/migrated.txt. `npm run lint` must pass with zero
   violations. Use `// design-guard-allow` only with a one-line reason, at most a few times.
5. Evidence. Before and after screenshots of every screen in docs/design-migration/<name>/.
6. Report: violations before and after (from `npm run guard:report`), files split, anything you
   found but did not change.

Module notes: <paste the row for this module from the table below>
```

### Order and notes

Order: fiveS (pilot), Login and LandingPage, cft, dwm, safety, redflag, kaizen, ppsr, checklist, ford, mps, dashboard, SuperAdmin.

| Module | Folder | Size | Notes |
|---|---|---|---|
| 5S (pilot) | `src/fiveS` | 2 files | Smallest module. Use it to prove the template and tune the primitives before anything else. |
| Login, Landing | `src/Login`, `src/LandingPage` | 4 files | First impression. Landing becomes a calm launcher: module name, one line, status counts. No glass, no gradient. |
| CFT awards | `src/cft` | 2 files | CftMonthlyAwards is 1,432 lines: split. Award lists are tables, not trophy cards. |
| DWM | `src/dwm` | 1 file, 758 lines | Currently dark with emerald accents. Light theme; split into sections. |
| Safety | `src/safety` | 16 files | Has its own CameraModal copy. Diff the four CameraModal files (shared, checklist, safety, redflag), merge into one in `src/ui` or `src/lib`, and delete the copies. Incident severity is a status: danger / warn / ok. |
| Red Flag | `src/redflag` | 12 files | RedFlagSheetForm (1,776) and RedFlagActionModal (1,450): split. A red flag is the product's strongest status: danger stripe, not a red decoration. |
| Kaizen | `src/kaizen` | 9 files | KaizenSheetForm and KaizenSpreadsheet are sheet-like and print on A3 landscape: keep print output identical. Presentation mode gets `data-theme="control-room"`. |
| PPSR | `src/ppsr` | 15 files | PpsrDashboard (3,588) and PpsrSystem (3,237): split first, into several sessions if needed. Ishikawa and elimination-tree SVGs: colors from tokens. Presentation mode gets control-room. Print stays identical. |
| Checklist | `src/checklist` | 9 files | Operator screens run on tablets: `data-density="touch"`. OperatorChecklist is 1,392 lines: split. |
| Ford | `src/ford` | 23 files | MobileScannerTerminal (1,355) is a scanner UI: `data-density="touch"`, large targets, success and failure shown by text and icon as well as color. Keep the QR label print CSS working. |
| MPS | `src/mps` | 26 files | MondayReviewCockpit (3,950) and VendorScheduleManager (2,768): split into several sessions. Dense tables: `data-density="compact"`. Heatmap colors: a single-hue brand scale, with danger only for real shortfalls. |
| Dashboards | `src/dashboard`, `src/sfc`, `src/components/charts` | 6+ files | Dashboard.tsx is 3,251 lines: split. Stats use the Stat primitive, charts follow the chart rules. ExecutiveAnalyticsBoard may use control-room if it is shown on a wall display. |
| SuperAdmin | `src/SuperAdmin` | 1 file, 5,584 lines | Split first into about ten files (users, roles, modules, audit, and so on) as its own pull request, then reskin. Compact density. |

---

## Stage 5: Ratchet

```
Goal: lock the design in and remove the temporary bridge.

1. Run `npm run guard:report`. Every rule must be 0 for src/. Fix leftovers with ui/ primitives.
2. Replace src/design/migrated.txt with a single line containing a dot (.) so every folder is
   checked from now on.
3. In tokens.css delete the whole "Legacy bridge" block. At the very top of the first @theme block
   add `--color-*: initial;` and add `--color-white: #FFFFFF;` (for text on solid buttons).
   Build. Any raw color class that survived now renders unstyled, so it is easy to spot. Fix and repeat.
4. Delete dead code found along the way: duplicate CameraModal files, unused files in src/,
   and anything Stage 0 left on the approval list.
5. Add a short section to DOCUMENTATION.md (Contribution Guide) pointing to DESIGN_LANGUAGE.md and
   AGENTS.md, and mention that `npm run lint` includes the design guard.
6. Run the full regression checklist from Stage 3 plus a print preview of one Kaizen sheet and one
   PPSR sheet, and compare with the Stage 1 screenshots.

Acceptance: guard reports zero, build passes, the bridge is gone, DESIGN_LANGUAGE.md and AGENTS.md
are linked from the docs.
```

---

## Review checklist for every pull request

- `npm run lint` and `npm run build` pass.
- Screenshots before and after for each changed screen.
- No behavior change: same data, same actions, same permissions.
- No raw palette class, hex, gradient, blur, ALL CAPS or sub-12px text (the guard checks this).
- Status colors only mean status; every status also has a word or icon.
- Keyboard: Tab reaches every control, focus is visible, Esc closes dialogs.
- Touch screens: `data-density="touch"` where the notes say so.
- Print output unchanged for Kaizen and PPSR sheets.
