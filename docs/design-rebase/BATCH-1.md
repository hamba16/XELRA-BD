# Batch 1

Completed:

- Added `apps/web/src/design/tokens.css`, `glass.css`, `GlassProvider.tsx`, `SectionScope.tsx`, `LiquidSegmented.tsx`, `refraction.ts` and `motion.ts`.
- Added local Inter variable font packaging through `@fontsource-variable/inter`.
- Added Glass, Density and Motion preferences to Settings Appearance.
- Added the development-only `/__style` laboratory route.
- Added `check:palette` and `check:palette:strict`.
- Wrapped the signed-in app in `GlassProvider` and `SectionScope`.

Validation:

- `npm run typecheck` passed.
- `npm run build` passed with the production JavaScript budget at 235492 bytes gzip.
- `npm run check:palette` passed by report mode and listed 73 legacy colour literals expected before strict migration.
