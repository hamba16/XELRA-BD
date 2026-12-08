# Crossing token decisions
Brand values and Crossing rules supersede earlier values. Theme and section overrides share the same owner.
| Token | Chosen values (light, dark or scope) | Superseded values |
|---|---|---|
| `--x-canvas` | Removed; no longer part of the design contract | `#0c0e12`, `#111111`, `var(--brand-cream)`, `var(--canvas)` |
| `--x-glass` | Removed; no longer part of the design contract | `#1b1e23`, `#fbf9f5`, `rgb(255 255 255 / 34%)`, `rgb(255 255 255 / 52%)`, `rgb(255 255 255 / 66%)`, `rgb(28 28 27 / 68%)`, `rgb(30 33 39 / 56%)`, `var(--surface)` |
| `--x-glass-strong` | Removed; no longer part of the design contract | `#22262c`, `#ffffff`, `rgb(255 255 255 / 46%)`, `rgb(255 255 255 / 72%)`, `rgb(255 255 255 / 92%)`, `rgb(28 28 27 / 94%)`, `rgb(36 40 47 / 76%)`, `var(--surface-solid)` |
| `--x-accent` | Removed; no longer part of the design contract | `#24598c`, `#a82a35`, `#f1eee8`, `var(--action)`, `var(--brand-cream)`, `var(--brand-indigo)`, `var(--brand-ink)`, `var(--brand-red)`, `var(--x-indigo)`, `var(--x-ink)`, `var(--x-red)` |
| `--x-accent-2` | Removed; no longer part of the design contract | `#2f6aa3`, `#3a3d42`, `#c03a45`, `#d8d3ca`, `var(--action)`, `var(--brand-ink)`, `var(--cream-300)`, `var(--x-indigo-2)`, `var(--x-red-2)` |
| `--x-accent-on` | Removed; no longer part of the design contract | `#0c0e12`, `#f1eee8`, `#fff`, `var(--action-on)`, `var(--brand-ink)`, `var(--brand-white)` |
| `--x-accent-soft` | Removed; no longer part of the design contract | `#2b2b29`, `color-mix(in srgb, var(--section) 8%, transparent)`, `rgb(11 12 13 / 7%)`, `rgb(13 50 81 / 9%)`, `rgb(153 25 35 / 9%)`, `rgb(210 64 75 / 18%)`, `rgb(255 255 255 / 8%)`, `rgb(61 123 181 / 20%)`, `var(--cream-200)`, `var(--indigo-50)`, `var(--red-50)` |
| `--font-ui` | `"Montserrat Variable","Inter Variable",system-ui,sans-serif` | `"Inter Variable",system-ui,sans-serif`, `"Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif`, `var(--brand-font-sans)` |
| `--font-sans` | `var(--font-ui)` | `var(--brand-font-sans)`, `var(--font-ui)` |
| `--font-display` | `var(--font-ui)` | `Georgia, "Times New Roman", serif`, `var(--brand-font-sans)`, `var(--font-ui)` |
| `--action-on` | `var(--brand-white)` / `var(--brand-ink)` | `#080808`, `#0c0e12`, `#f1eee8`, `#fff`, `#ffffff`, `var(--brand-ink)`, `var(--brand-white)` |
| `--lg-refract` | Removed; no longer part of the design contract | `blur(var(--lg-blur))` |
| `--brand-red` | `#991923` | `#991923` |
| `--brand-indigo` | `#0d3251` | `#0d3251` |
| `--brand-ink` | `#111111` | `#111111` |
| `--brand-cream` | `#f4f0e8` | `#f4f0e8`, `#f7f7f5` |
| `--brand-paper` | `#fcfaf6` | `#ffffff` |
| `--red-900` | `#53090f` | `#4d0d12`, `#53090f` |
| `--red-500` | `var(--brand-red)` | `#991923`, `var(--brand-red)` |
| `--red-400` | `#d4505f` | `#ae3549`, `#c97c77` |
| `--red-300` | `#e1b0ac` | `#c36175`, `#e1b0ac` |
| `--red-200` | `#f1d7d5` | `#d796a2`, `#f1d7d5` |
| `--red-50` | `#f9edec` | `#f8e9ec`, `#f9edec` |
| `--indigo-900` | `#041729` | `#041729`, `#061a2b` |
| `--indigo-500` | `var(--brand-indigo)` | `#0d3251`, `var(--brand-indigo)` |
| `--indigo-400` | `#53667a` | `#3d5573`, `#53667a` |
| `--indigo-300` | `#9fabb6` | `#6c8196`, `#a2b0be` |
| `--indigo-200` | `#d0d7de` | `#9fabb6`, `#d0d7de` |
| `--indigo-50` | `#eaedf0` | `#eaedf0`, `#ebedf1` |
| `--font-mono` | `ui-monospace,Consolas,monospace` | `ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace`, `ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace` |
| `--paper` | `var(--canvas)` | `#080808`, `#111111`, `var(--brand-cream)` |
| `--canvas` | `var(--brand-cream)` / `#151515` | `#0e0f11`, `#111111`, `var(--brand-cream)`, `var(--paper)` |
| `--surface` | `var(--sheet)` | `#15171a`, `#1c1c1b`, `#ffffff`, `var(--brand-white)` |
| `--surface-solid` | `var(--sheet)` | `#1c1c1b`, `var(--brand-white)`, `var(--surface)` |
| `--raised` | `var(--sheet)` | `#1b1e22`, `#2b2b29`, `var(--brand-paper)`, `var(--brand-white)` |
| `--text` | `var(--brand-ink)` / `var(--brand-cream)` | `#f5f1e8`, `var(--brand-cream)`, `var(--brand-ink)` |
| `--text-muted` | `#55534f` / `#c4c0b8` | `#3a3a38`, `#646464`, `#a8a8a3`, `#bab6ae` |
| `--text-2` | `var(--text)` | `var(--text)`, `var(--text-muted)` |
| `--text-3` | `var(--text-muted)` | `var(--text-muted)` |
| `--hairline` | `var(--rule)` | `#2b2b29`, `#51504d`, `#dcdcd9`, `var(--brand-line)`, `var(--control-border)` |
| `--hair` | `var(--rule)` | `rgb(255 255 255 / 0.1)`, `var(--brand-line)`, `var(--hairline)` |
| `--control-border` | `#8a8a85` / `#96968f` | `#646464`, `#767671`, `#88857d`, `#a8a8a3` |
| `--workspace-rule` | Removed; no longer part of the design contract | `var(--brand-line)`, `var(--hairline)` |
| `--workspace-hover` | Removed; no longer part of the design contract | `#202429`, `#2b2b29`, `#ede9e0`, `var(--cream-200)` |
| `--workspace-blue` | Removed; no longer part of the design contract | `#bab6ae`, `var(--brand-indigo)`, `var(--indigo-200)`, `var(--text-muted)` |
| `--rail-bg` | `var(--brand-black)` | `#080808`, `#111111`, `var(--brand-black)` |
| `--rail-text` | `var(--brand-cream)` | `#f7f7f5`, `var(--brand-cream)` |
| `--rail-muted` | `var(--indigo-200)` | `#bab6ae`, `#d0d7de`, `var(--indigo-100)`, `var(--indigo-200)` |
| `--section` | `var(--brand-ink)` / `var(--brand-red)` / `var(--brand-indigo)` | `var(--brand-cream)`, `var(--brand-indigo)`, `var(--brand-ink)`, `var(--brand-red)` |
| `--section-on` | `var(--brand-white)` | `#fff`, `var(--brand-cream)`, `var(--brand-ink)`, `var(--brand-white)` |
| `--section-text` | `var(--brand-ink)` / `var(--brand-red)` / `var(--brand-indigo)` / `var(--brand-cream)` / `var(--red-300)` / `var(--indigo-200)` | `color-mix(in oklab, var(--brand-indigo) 45%, #fff)`, `color-mix(in oklab, var(--brand-red) 52%, #fff)`, `var(--brand-cream)`, `var(--brand-indigo)`, `var(--brand-ink)`, `var(--brand-red)`, `var(--indigo-200)`, `var(--red-200)` |
| `--lens` | `var(--section)` | `var(--brand-cream)`, `var(--brand-ink)`, `var(--indigo-400)`, `var(--indigo-500)`, `var(--ink)`, `var(--red-400)`, `var(--red-500)`, `var(--text)` |
| `--lens-text` | `var(--section-text)` | `var(--brand-cream)`, `var(--brand-ink)`, `var(--indigo-300)`, `var(--indigo-500)`, `var(--ink)`, `var(--red-300)`, `var(--red-500)`, `var(--text)` |
| `--lens-soft` | `var(--hover)` | `#101c28`, `#1d1d1c`, `#2a1315`, `#2b2b29`, `#ecece9`, `var(--cream-200)`, `var(--indigo-50)`, `var(--red-50)` |
| `--lens-on` | `var(--section-on)` | `#111111`, `#ffffff`, `var(--brand-ink)`, `var(--brand-white)` |
| `--action` | `var(--brand-ink)` / `var(--brand-cream)` | `#f7f7f5`, `var(--brand-cream)`, `var(--brand-ink)` |
| `--x-red` | Removed; no longer part of the design contract | `var(--brand-red)`, `var(--red-400)` |
| `--x-red-2` | Removed; no longer part of the design contract | `var(--red-300)`, `var(--red-400)` |
| `--x-indigo` | Removed; no longer part of the design contract | `var(--brand-indigo)`, `var(--indigo-400)` |
| `--x-indigo-2` | Removed; no longer part of the design contract | `var(--indigo-300)`, `var(--indigo-400)` |
| `--x-ink` | Removed; no longer part of the design contract | `var(--brand-ink)` |
| `--x-cream` | Removed; no longer part of the design contract | `var(--brand-cream)` |
| `--x-text` | Removed; no longer part of the design contract | `#f1eee8`, `var(--brand-cream)`, `var(--brand-ink)`, `var(--text)` |
| `--x-text-2` | Removed; no longer part of the design contract | `#646464`, `#a8a8a3`, `#c2c6cc`, `var(--text-muted)` |
| `--x-text-3` | Removed; no longer part of the design contract | `#646464`, `#9aa0a8`, `#a8a8a3`, `var(--text-3)` |
| `--x-accent-text` | Removed; no longer part of the design contract | `#9cc7ef`, `#f1eee8`, `#ff8f97`, `var(--brand-cream)`, `var(--brand-indigo)`, `var(--brand-ink)`, `var(--brand-red)`, `var(--indigo-200)`, `var(--red-200)`, `var(--section-text)`, `var(--x-indigo)`, `var(--x-red)` |
| `--x-ok` | Removed; no longer part of the design contract | `#5fd39a`, `var(--brand-green-300)`, `var(--brand-green-700)`, `var(--ok)` |
| `--x-ok-bg` | Removed; no longer part of the design contract | `#1c1c1b`, `color-mix(in srgb, var(--ok) 12%, var(--surface))`, `rgb(95 211 154 / 14%)`, `var(--brand-green-50)` |
| `--x-warn` | Removed; no longer part of the design contract | `#f2b65a`, `var(--brand-amber-300)`, `var(--brand-amber-700)`, `var(--warn)` |
| `--x-warn-bg` | Removed; no longer part of the design contract | `#1c1c1b`, `color-mix(in srgb, var(--warn) 12%, var(--surface))`, `rgb(242 182 90 / 14%)`, `var(--brand-amber-50)` |
| `--x-danger` | Removed; no longer part of the design contract | `#ff7b85`, `var(--brand-alert-300)`, `var(--brand-alert-700)`, `var(--danger)` |
| `--x-danger-bg` | Removed; no longer part of the design contract | `#1c1c1b`, `color-mix(in srgb, var(--danger) 12%, var(--surface))`, `rgb(255 123 133 / 14%)`, `var(--brand-alert-50)` |
| `--x-info` | Removed; no longer part of the design contract | `#8cc0ef`, `var(--brand-indigo)`, `var(--indigo-200)`, `var(--info)` |
| `--x-info-bg` | Removed; no longer part of the design contract | `#1c1c1b`, `color-mix(in srgb, var(--info) 12%, var(--surface))`, `rgb(140 192 239 / 14%)`, `var(--indigo-50)` |
| `--ok` | `#2f6b4f` / `#95c9ab` | `#1f6f4a`, `#5bbf8f`, `var(--x-ok)` |
| `--warn` | `#8a5a12` / `#e6be7e` | `#8a5300`, `#e0a458`, `var(--x-warn)` |
| `--danger` | `var(--brand-red)` / `var(--red-300)` | `#a3201c`, `#ef8a85`, `var(--x-danger)` |
| `--info` | Removed; no longer part of the design contract | `#2f6a9e`, `#7fb2e0`, `var(--x-info)` |
| `--x-glass-sunk` | Removed; no longer part of the design contract | `#15181c`, `#f4f1ea`, `rgb(0 0 0 / 72%)`, `rgb(235 229 216 / 72%)`, `rgb(255 255 255 / 5%)`, `var(--paper)` |
| `--x-glass-edge` | Removed; no longer part of the design contract | `rgb(244 240 232 / 14%)`, `rgb(255 255 255 / 14%)`, `rgb(255 255 255 / 80%)`, `var(--hairline)` |
| `--x-glass-line` | Removed; no longer part of the design contract | `rgb(17 17 17 / 12%)`, `rgb(244 240 232 / 14%)`, `rgb(255 255 255 / 10%)`, `var(--hairline)` |
| `--x-glass-blur` | Removed; no longer part of the design contract | `0px`, `24px` |
| `--x-glass-sat` | Removed; no longer part of the design contract | `100%`, `135%` |
| `--lg-blur` | Removed; no longer part of the design contract | `14px`, `24px` |
| `--lg-sat` | Removed; no longer part of the design contract | `1.06`, `1.35` |
| `--x-shadow` | Removed; no longer part of the design contract | `0 1px 1px rgb(0 0 0 / 30%), 0 12px 32px -8px rgb(0 0 0 / 55%)`, `0 1px 2px rgb(0 0 0 / 30%), 0 6px 20px rgb(0 0 0 / 35%)`, `0 1px 2px rgb(17 17 17 / 6%), 0 6px 20px rgb(17 17 17 / 8%)`, `none` |
| `--x-shadow-lift` | Removed; no longer part of the design contract | `0 18px 48px rgb(0 0 0 / 55%)`, `0 18px 48px rgb(17 17 17 / 16%)`, `0 2px 4px rgb(0 0 0 / 35%), 0 20px 44px -10px rgb(0 0 0 / 60%)`, `none` |
| `--x-r-panel` | Removed; no longer part of the design contract | `12px`, `var(--radius-card)` |
| `--x-r-card` | Removed; no longer part of the design contract | `12px`, `var(--radius-card)` |
| `--x-r-ctl` | Removed; no longer part of the design contract | `8px`, `var(--radius-ctl)` |
| `--radius-ctl` | `var(--r-2)` | `2px`, `8px` |
| `--radius-card` | `var(--r-2)` | `0`, `12px` |
| `--radius-chrome` | `var(--r-3)` | `0`, `12px` |
| `--radius-pill` | `var(--r-pill)` | `999px` |
| `--r-0` | `0` | `0` |
| `--r-1` | `4px` | `var(--radius-ctl)` |
| `--x-gap` | Removed; no longer part of the design contract | `24px`, `var(--s5)` |
| `--x-rail` | Removed; no longer part of the design contract | `248px`, `76px`, `var(--rail-width)` |
| `--x-inset` | Removed; no longer part of the design contract | `16px`, `var(--s3)` |
| `--rail-width` | `248px` | `224px`, `248px`, `76px` |
