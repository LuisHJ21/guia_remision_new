---
version: 1
slug: "web-src-guia-guiapage-tsx"
primary_target: "web/src/guia/GuiaPage.tsx"
related_targets: ["web/src/layout/AppShell.tsx"]
---

# Surface brief: formulario de guía (GuiaPage)

- Scope: web/src/guia/GuiaPage.tsx and its shell (AppShell), shared primitives (components/ui.tsx, Combobox, Modal, Toast), login, preview, historial.
- Mode: Operate.
- Audience/job: field and office staff issue a SUNAT guía fast, often on a phone outdoors (see PRODUCT.md).
- Success: issue a guía faster.
- Must not change: section order (datos → participantes → doc relacionado → bienes → traslado → transporte → conductor → puntos → observaciones).
- Must not feel: generic, over-decorated, hard for new users, illegible in sun.
- Craft bar: Stripe Dashboard (user named).
- Open decisions: offline drafts.

## Direction contract

THESIS: The category standard executed at Stripe Dashboard precision: a form that always says what is missing and what happens next. Refuses the soft-grey SaaS card stack where status hides in small red text.

OWN-WORLD: White surfaces on a cool near-white ground, one hairline border weight, ink text, the group's deep blue as the only accent (primary actions, focus, selection). State colours only carry meaning: green accepted, amber pending ticket, red error. Pill status badges with a dot, tabular figures, one sans family.

STORY: The user picks the guide type, fills the sections in order, sees per-section progress and the next missing field, saves, then sends to SUNAT and reads the status badge.

FIRST VIEWPORT: Desktop/tablet: header with company and type tabs; page title with status badge; two columns, form sections left, sticky summary right (status, section checklist with counts, totals, Guardar). Phone: single column; summary collapses to the bottom bar with the next missing field and Guardar.

FORM: canon (standing exit, user's choice), seed:01593ce108e23f16.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
