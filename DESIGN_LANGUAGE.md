# Cockpit design language

Version 1.0. Applies to KSPGCockpit and to every project built after it.
The single source of truth for values is `tokens.css`. This file explains how to use them.

## 1. What this is for

Cockpit is used by operators on tablets at the line, committee members reviewing sheets, and managers reading tables at a desk. They are not browsing, they are doing a job: record something, review something, act on something. The interface should feel like a well-made inspection sheet: calm, exact, easy to scan, quiet until something needs attention.

### Five principles

1. Status is the only loud thing. Color means ok, warning or danger. Nothing else gets color except the single brand accent.
2. Data first. Tables, numbers and forms are the product. Decoration never competes with them.
3. Say what it does. Labels use plain verbs and the user's own vocabulary (Kaizen, PPSR, red flag, 5S).
4. Same thing, same look. A button, a badge or a table looks identical in every module. If two screens differ, one of them is wrong.
5. Built for the floor. Readable at arm's length, usable with a gloved thumb, no reliance on color alone.

### The one signature: the Andon stripe

Shop floors signal status with Andon lights. We borrow that. A row or card that needs attention carries a 4px stripe on its left edge in the status color (danger, warn, ok) and a text label saying the same thing. This is the only decorative device in the product. Everything else stays flat and quiet so the stripe reads at a glance.

## 2. Color

Use semantic tokens only. Never a raw Tailwind palette class (`bg-emerald-600`), never a hex value.

| Token | Hex | Use |
|---|---|---|
| `canvas` | #F5F7F8 | Page background |
| `surface` | #FFFFFF | Cards, tables, dialogs |
| `sunken` | #EAEDF0 | Table headers, wells, selected rows |
| `line` | #D8DDE1 | Dividers, card borders |
| `control` | #82878A | Borders of inputs and checkboxes |
| `ink` | #303538 | Primary text |
| `ink-muted` | #696E71 | Secondary text, placeholders |
| `ink-faint` | #82878A | Disabled and decorative only. Never for text people must read |
| `brand` / `brand-strong` | #215E7A / #164A61 | Primary buttons, links, focus ring. Strong is hover and pressed |
| `brand-tint` / `brand-ink` | #EFF8FE / #164A61 | Selected nav item, info banner, and the text on them |
| `ok` / `ok-tint` / `ok-ink` | #387E4F / #F0FAF2 / #1A502D | Done, passed, within limits |
| `warn` / `warn-tint` / `warn-ink` | #946100 / #FBEAD3 / #4B2D00 | Needs attention soon |
| `danger` / `danger-tint` / `danger-ink` | #B63E38 / #FFF2EF / #791E1B | Stop, failed, overdue, red flag |

How to use status: solid color for a stripe, dot or filled button; tint as background; ink for text on the tint. Example badge: `bg-warn-tint text-warn-ink`.

Rules:
- Module identity is not a color. Kaizen is not green and PPSR is not indigo. Modules are told apart by name and icon.
- Draft, closed and archived are neutral (`bg-sunken text-ink-muted`), not a status color.
- Info and selection use the brand tint. There is no separate "info blue".
- Charts: the main series uses `brand`, comparison or target uses `ink-muted`, and `ok` / `warn` / `danger` only when the data itself means that. Maximum four series. Gridlines use `line`. Pass colors as `var(--color-brand)`, not hex.
- Color never carries meaning alone: every status has a word or an icon beside it.

Contrast (WCAG AA needs 4.5 for text): ink on surface 12.4, ink on canvas 11.6, ink-muted on surface 5.2, white on brand 7.1, white on danger 5.6, white on warn 5.3, white on ok 4.9, ok-ink on ok-tint 8.8, warn-ink on warn-tint 10.6, danger-ink on danger-tint 9.5. `ink-faint` is 3.6 and is therefore not for reading.

## 3. Type

One family: IBM Plex Sans, falling back to Segoe UI. IBM Plex Mono (`font-code`) is for identifiers only: part numbers, serials, red flag IDs. It is not a decorative "technical" label font.

| Role | Classes | Size |
|---|---|---|
| Page title | `text-xl font-semibold` | 20px |
| Section title | `text-base font-semibold` | 16px |
| Body | `text-sm` | 14px |
| Table header, caption | `text-xs font-medium text-ink-muted` | 12px |

- Weights are 400, 500 and 600. Nothing heavier.
- 12px is the smallest text in the product. Nothing under it.
- Sentence case everywhere. No ALL CAPS, no letter-spaced labels, no eyebrow line above headings.
- Numbers in tables and stats use `tabular-nums` and are right-aligned.
- Line length for prose stays under 80 characters (`max-w-prose`).

## 4. Space, shape, depth

- 4px grid. Page padding 24px desktop, 16px on small screens. Gap between cards 16px. Gap between form fields 16px.
- Radius: 4px for badges, 6px for buttons and inputs, 8px for cards and dialogs. 8px is the maximum. `rounded-full` is for avatars and status dots only.
- Depth: cards are flat, with a 1px `line` border. `shadow-sm` is allowed on sticky headers. `shadow-overlay` is for dialogs, menus and toasts only.
- No gradients, no blur, no glass, no glow, no decorative blobs. Surfaces are flat fills.

### Density

Set `data-density` on a container. Primitives read `--control-h` and `--row-h`.

| Value | Control / row height | Use |
|---|---|---|
| (default) | 36px / 40px | Desktop forms and pages |
| `touch` | 44px / 52px | Tablets and kiosks on the shop floor: Checklist, Ford scanner, Safety reporting |
| `compact` | 32px / 32px | Dense office tables: MPS, admin lists |

### Themes

Light is the product. `data-theme="control-room"` is a deliberate dark theme for wall displays and the presentation modes (Kaizen, PPSR). Put it on the presentation root only. It overrides the same semantic tokens, so no component changes.

## 5. Components

All live in `src/ui/`. A screen composes them and never styles a button, input, table, badge or dialog by hand.

- Button. Variants: primary, secondary, ghost, danger. One primary button per view. Label is a verb phrase: "Save changes", "Raise red flag", "Export to PDF". Never "Submit" or "OK". Loading state shows a spinner and disables the button.
- Field, Input, Select, Textarea, Checkbox. Label above the control, always visible (a placeholder is not a label). Hint below in `ink-muted`. Error replaces the hint, in `danger-ink`, and says what is wrong and how to fix it.
- Card. Flat, 1px `line` border, 16px padding. Optional `stripe` prop for the Andon stripe.
- Badge. Sentence-case word, 4px radius, tint background and ink text. One of: neutral, info, ok, warn, danger. Optional dot.
- Table. Sticky header on `sunken`, 1px row dividers, row hover on `sunken`, optional Andon stripe per row, numeric columns right-aligned. Empty table shows an EmptyState, never a blank grid.
- Dialog. Native `<dialog>`. Title, body, footer with actions, primary on the right. Closes on Esc. Use for decisions and short forms only. A long form is a page.
- Tabs. Underline style, brand underline on the active tab. Tabs switch views of the same record, they are not navigation between modules.
- PageHeader. Title, one line of description, actions on the right. Every page starts with it.
- Stat. The number first, large; a short label beneath it. No icon tile, no gradient, no sparkline unless the trend is the point.
- Banner. Inline message with tone. For things that stay on the page until resolved.
- Toast. Confirms an action that just happened, in the past tense ("Saved", "Red flag raised"). Disappears on its own.
- EmptyState. Says what is missing and offers the next action: "No red flags this week. Raise one when you see a problem."
- Skeleton, Spinner. The only animations allowed on their own.

Icons come from lucide at 16px or 20px with stroke 1.75. An icon appears only when it adds meaning, always beside text or with an aria-label. No colored icon tiles.

## 6. Layout

- Shell: 48px top bar (product name, current module, user menu) and a 232px left navigation that collapses to 56px. Selected item uses `brand-tint` with `brand-ink` text.
- Page: PageHeader, then content on `canvas`, max width 1536px, centered.
- Patterns: list (filters above a Table), list and detail (Table with a side panel), form page (single column, max 640px, actions at the bottom), dashboard (a row of Stats, then Cards of Tables and charts).
- Every screen is reachable by URL. Links to a record are shareable.
- Print (Kaizen and PPSR A3 sheets): white background, stripes and badges keep their color, navigation hidden. The `@media print` block in `index.css` stays.

## 7. Words

Words are part of the design. They make the interface easier to use or they do not belong.

- Name things the way users do. Use active voice and plain verbs.
- A button says what happens. The toast afterwards uses the same verb: "Publish" then "Published".
- Errors say what went wrong and how to fix it. They do not apologize and are never vague: "Photo is larger than 10 MB. Choose a smaller photo."
- Empty screens point to the next action.
- No filler, no exclamation marks, no emoji, no "→" appended to button text.

## 8. Accessibility

- Visible focus on every control: 2px `brand` ring with 2px offset (set globally in `tokens.css`).
- Touch targets are 44px in `touch` density.
- Text contrast at least 4.5:1, control borders at least 3:1.
- Respect `prefers-reduced-motion` (set globally).
- Dialogs trap focus and restore it on close (native `<dialog>` does this).
- Never rely on color alone.

## 9. What not to do

These are the marks of a screen nobody designed. A pull request that adds one is sent back.

- Glow blobs, gradient buttons or text, frosted glass, `backdrop-blur`.
- Pulsing dots or "LIVE" badges as decoration.
- ALL CAPS or letter-spaced labels, eyebrow text above headings, monospace for small labels.
- Colored icon tiles, a row of identical stat cards with a colored square icon each.
- Numbered markers (01, 02, 03) on content that is not a sequence.
- Hover lift or scale on cards, fade-and-slide entrances on every section.
- Sparkles, wand or bot icons for features. Name the feature by what it does.
- Corners above 8px, font weight above 600, text under 12px, shadows heavier than `shadow-sm` outside overlays.
- Raw palette classes, hex colors, one-off button styles.

`scripts/design-guard.mjs` enforces most of this automatically.

## 10. Using this in a new project

1. Create the project with React, Vite and Tailwind CSS 4.
2. Copy `tokens.css` to `src/design/` and import it after `tailwindcss` in your main CSS file. Delete the "Legacy bridge" block at the bottom, a new project does not need it.
3. Build the `src/ui/` primitives from section 5, or copy them from Cockpit.
4. Copy `scripts/design-guard.mjs` and `AGENTS.md`. Put `.` in `src/design/migrated.txt` so every folder is checked.
5. Add `"lint": "tsc --noEmit && node scripts/design-guard.mjs"` to `package.json`.

## 11. Changing this language

Change a value in `tokens.css` and the whole product follows. Change a rule in this file, bump the version at the top and say why in the pull request. Do not override a token inside a module.
