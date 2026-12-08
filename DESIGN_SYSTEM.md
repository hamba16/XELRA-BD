# The Crossing System

XELRA uses frosted glass cards and the solid, independently scrolling side menu over the Dreniak arcs (see `docs/decisions/2026-12-08-restored-glass-look.md`).
The shared token authority is `packages/lab/src/ui/tokens.css`.

The sole entry is `apps/web/src/style.css`: tokens, base, chrome, surfaces, pages, accessibility.
The five app sheets own foundational elements, shell, reusable surfaces, page arrangements and user preferences respectively.
Custom properties and selectors have one file owner; theme and responsive overrides stay with that owner.

Engineering uses red, Asset Management indigo, corporate content ink on cream.
Primary actions use ink; dark mode reverses them to cream. Destructive actions retain words and icons.
Status always has text. Division identity never grants permission.
Dark is the startup default; an explicit theme choice is saved per profile. Light mode uses muted stone-grey surfaces, restrained highlights and faint division arcs while retaining readable text and control borders.
Shared XELRA marks cross Engineering red with Asset Management blue. Dark-surface tints and light-surface core colours come from the token authority; `scripts/brand-assets.mjs` exports the matching SVG, PNG and ICO assets. The expanded sidebar shows only the full wordmark, and the collapsed sidebar shows only its standalone symbol.

Montserrat Variable is self-hosted (Inter remains the fallback). The type scale is 12, 13, 14, 16, 20, 24, 32, 38, 44 and 52 pixels, plus one display size for the sign-in statement.
Figures use tabular numerals. Headings use negative tracking and sentence case.
Radii are 4, 8, 12, 18 (cards) and 24 pixels (division bands, sign-in card), with a pill for status and lens controls.
Glass cards carry a thin light edge and a soft shadow; rows inside them use rules.

`apps/web/src/design/PageParts.tsx` owns Overview, Collection, Detail, Workflow and Reader, with named slots for heading, filters, tabs, key figures, status, actions, aside and pagination.
Existing RPCs, draft storage, field queue identity boundaries and private file delivery remain responsible for behaviour.
The registry in `apps/web/src/modules.ts` supplies navigation and module truth. Planned items are explicitly unavailable.

The rail is 248 pixels, or 76 collapsed. Its scrollbar is hidden, account controls remain fixed, and custom icons follow division identity. Theme, notifications and region controls stay in the header. Below 768 pixels, a navigation sheet and scrolling bottom bar use the same labels and order.
Controls use a minimum 44 pixel height; focus is visible. Reduced motion, reduced transparency and forced-colour preferences have explicit fallbacks.
Backdrop blur occurs only on glass-prefixed selectors in the chrome sheet; glass colours and edges are tokens. Tables, charts and form fields are not glass.

Dashboard figures come from the permission-filtered snapshot or the profile-scoped local queue.
Missing records use explicit empty states. Synthetic records remain in development-only modules.
Charts retain text or table explanations. No marketing artwork appears inside content.

Token conflict decisions are in `docs/design/TOKENS.md`.
Architecture tests enforce the entry, ownership, palette, glass allowlist and CSS/type/radius budgets.
Browser evidence and remaining acceptance boundaries are recorded in `docs/STATE.md` and `docs/UI_REVIEW.md`.

<!-- tokens:start -->
| Token | Base value |
|---|---|
| --brand-red | #991923 |
| --brand-indigo | #0d3251 |
| --brand-ink | #111111 |
| --brand-cream | #f4f0e8 |
| --r-1 | 4px |
| --r-2 | 8px |
| --r-3 | 12px |
| --r-pill | 999px |
| --r-sig | 28px 6px 28px 6px |
| --t-fast | 120ms |
| --t-base | 200ms |
| --t-slow | 320ms |
| --fs-1 | .75rem |
| --fs-2 | .8125rem |
| --fs-3 | .875rem |
| --fs-4 | 1rem |
| --fs-5 | 1.25rem |
| --fs-6 | 1.5rem |
| --fs-7 | 2rem |
| --fs-8 | 2.75rem |
| --fs-9 | 2.375rem |
| --rail-width | 248px |
| --rail-collapsed | 76px |
<!-- tokens:end -->
