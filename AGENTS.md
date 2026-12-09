# Rules for AI agents working in this repo

Before you touch any UI, read `DESIGN_LANGUAGE.md` in the repo root. These rules are not optional.

1. Use components from `src/ui/` (Button, Field, Card, Badge, Table, Dialog, Tabs, PageHeader, Stat, Banner, Toast, EmptyState). Never hand-style a button, input, table, badge or dialog.
2. Use semantic tokens only (`bg-surface`, `text-ink-muted`, `bg-ok-tint`, `text-danger-ink`). No raw palette classes like `bg-emerald-600`, no hex colors, no `[#...]` classes.
3. Color means status. Do not use color to decorate or to tell modules apart.
4. Banned: gradients, blur, glow blobs, corners above 8px, font weight above 600, text under 12px, ALL CAPS or tracked labels, `font-mono` for labels, pulsing decoration, sparkle or bot icons.
5. Sentence case. Buttons are verb phrases ("Save changes"). Errors say what is wrong and how to fix it.
6. Modules live in `src/modules/<name>/`, import only from `src/ui/` and `src/lib/`, never from each other. Keep files under about 500 lines.
7. Do not change behavior, API calls or state while restyling. If you find a bug, report it and leave it.
8. Before you finish, run `npm run lint` (type check plus design guard) and `npm run build`. Both must pass.
