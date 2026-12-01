# Dreniak Website Design Language

## Source

Primary local source: `D:\PROBOOK\DreniakSite`.

The local Dreniak site confirms the following shared colours and typography:

- Ink: `#111111`
- Paper: `#f7f7f5`
- Cream: `#f5f1e8` is used as the XELRA target cream and is consistent with the site paper family.
- Engineering red: `#991923`
- Asset Management indigo: `#0d3251`
- Site muted status and document colours are neutral, not a rainbow of bright statuses.

The site is based on Inter, loaded as a local variable font through `@fontsource-variable/inter` in `D:\PROBOOK\DreniakSite\src\app\layout.tsx:1-17`. Its visible typography uses sentence case, negative tracking on display headings, small tracked eyebrows and strong but restrained hierarchy.

The site uses a white or cream paper canvas, thin grey rules, 12px or lower UI radii in operational components, and very limited large fills. Several public site components use circular controls and compact labels, but the XELRA workspace should remain more restrained and avoid pill-shaped primary actions.

## XELRA token decision

Use the real Dreniak values already present in XELRA:

- Corporate ink: `#0b0c0d`
- Cream canvas: `#f5f1e8`
- Paper surface: `#fcfaf6`
- Engineering red: `#991923`
- Asset indigo: `#0d3251`
- Muted success: `#2f6b4f`
- Muted warning: `#8a5a12`

Use Inter as the UI family where it can be locally packaged. The Dreniak site explicitly uses its own locally served Inter variable font. Sweet Sans is logo and editorial brand type and is not assumed licensed for UI.
