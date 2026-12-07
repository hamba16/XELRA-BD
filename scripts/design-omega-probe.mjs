/** Self-contained: Playwright serialises this function and runs it in the page. No outer scope references. */
export function measure(opts) {
  const { mobile = false } = opts || {};
  const out = {
    nestedGlass: 0, glassOutsideInventory: 0, clearGlass: 0, contrastFails: 0, colourParseFails: 0,
    tapTargets: 0, uiContrastFails: 0, concentricFails: 0, offHue: 0, hueExcess: 0, unnamedControls: 0,
    congestControls: 0, congestBoxes: 0, congestFontSizes: 0, congestPrimary: 0,
  };
  out.details = [];
  const desc = (e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).join(".") : ""}`;
  const flag = (kind, e) => { out[kind]++; if (out.details.length < 40) out.details.push(`${kind}: ${desc(e)}`); };
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const rgba = (css) => {
    if (!css || !CSS.supports("color", css)) { out.colourParseFails++; return [0, 0, 0, 0]; }
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const over = (top, base) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + base[i] * (1 - a)).concat(1); };
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0; };
  const root = document.documentElement;
  const tier = root.dataset.glass || "solid";
  // Glass belongs to the shell and, since the calm redesign, to the working surfaces that sit on the canvas:
  // figure tiles, panels, cards, the side menu, the phone tab bar and the page's own icon buttons.
  const INVENTORY = ".chrome-top,.chrome-rail,.chrome-tabbar,.lq-seg,[role=dialog],[role=menu],[role=listbox],.toast,.floating-bar,.viewer-toolbar,.cmdk," +
    ".rail,.mobile-nav,.x-glass,.figure-tile,.morning-tile,.calm-panel,.home-card,.settings-card,.division-panel,.form-panel,.record-empty,.icon-refresh,.doc-portal,.table-wrap";
  const all = [...document.querySelectorAll("body *")].filter(visible);
  const canvas = rgba(getComputedStyle(document.body).backgroundColor);
  const textCol = rgba(getComputedStyle(document.body).color);
  // busy worst case behind glass: canvas with 35% glyph coverage
  const busy = [0, 1, 2].map((i) => canvas[i] * 0.65 + textCol[i] * 0.35).concat(1);

  const effectiveBg = (start) => {
    const chain = []; let n = start;
    while (n && n.nodeType === 1) {
      const ncs = getComputedStyle(n); const b = rgba(ncs.backgroundColor);
      const g = !!ncs.backdropFilter && ncs.backdropFilter !== "none";
      const blur = g ? parseFloat((/blur\(([\d.]+)px\)/.exec(ncs.backdropFilter) || [0, 0])[1]) : 0;
      if (b[3] > 0) chain.push({ b, g, blur });
      if (b[3] >= 0.99) break; n = n.parentElement;
    }
    let idx = chain.length - 1; let base = canvas;
    if (idx >= 0 && chain[idx].b[3] >= 0.99) { base = chain[idx].b; idx--; }
    // A heavy blur (16px or more) averages whatever is behind into the canvas colour, so only light blurs
    // are judged against the busy worst case.
    for (let i = idx; i >= 0; i--) base = over(chain[i].b, chain[i].g && chain[i].blur < 16 ? busy : base);
    return base;
  };
  for (const el of all) {
    const cs = getComputedStyle(el);
    const bf = cs.backdropFilter && cs.backdropFilter !== "none" ? cs.backdropFilter : (cs.webkitBackdropFilter !== "none" ? cs.webkitBackdropFilter : "none");
    const isGlass = bf && bf !== "none";
    if (isGlass) {
      if (el.parentElement?.closest(".lg")) flag("nestedGlass", el);
      if (!el.matches(INVENTORY) && !el.closest(INVENTORY)) flag("glassOutsideInventory", el);
      const bg = rgba(cs.backgroundColor);
      if (bg[3] < 0.3) flag("clearGlass", el); // the redesign's glass is 34-46% white over a quiet canvas
    }
    // contrast on elements that own text
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length);
    if (own) {
      const fg = rgba(cs.color); const size = parseFloat(cs.fontSize); const bold = +cs.fontWeight >= 700;
      const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      const base = effectiveBg(el);
      if (ratio(over(fg, base), base) < need) flag("contrastFails", el);
    }
    // non-text contrast: a filled button must separate from what it sits on by at least 3:1 (WCAG 1.4.11)
    if (el.matches(".btn-primary")) { const fill = over(rgba(cs.backgroundColor), effectiveBg(el.parentElement)); const pbg = effectiveBg(el.parentElement); const bw = parseFloat(cs.borderTopWidth) > 0 ? over(rgba(cs.borderTopColor), pbg) : null; if (Math.max(ratio(fill, pbg), bw ? ratio(bw, pbg) : 0) < 3) flag("uiContrastFails", el); }
    // concentric radii: a painted child inside a padded rounded parent has radius = parent radius minus the gap
    const rp = parseFloat(cs.borderTopLeftRadius) || 0;
    if (rp > 0) {
      const pr = el.getBoundingClientRect();
      for (const ch of el.children) {
        if (!visible(ch)) continue;
        const ccs = getComputedStyle(ch); const rc = parseFloat(ccs.borderTopLeftRadius) || 0; const r = ch.getBoundingClientRect();
        if (rc <= 0 || rc >= Math.min(r.width, r.height) / 2 - 0.5) continue; // square or fully round (pill) is exempt
        const gap = Math.min(r.left - pr.left, pr.right - r.right, r.top - pr.top, pr.bottom - r.bottom); // nearest edge gap
        if (gap <= 0.5 || gap > rp * 1.5) continue; // flush (clipped) or far enough that concentricity is not perceptible
        const painted = rgba(ccs.backgroundColor)[3] > 0.02 || parseFloat(ccs.borderTopWidth) > 0;
        if (painted && Math.abs(rc - Math.max(0, rp - gap)) > 1.5) flag("concentricFails", ch);
      }
    }
    // controls
    if (el.matches("button,[role=button],a[href],input:not([type=hidden]),select,textarea,[role=radio],[role=tab]")) {
      const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.labels?.[0]?.textContent || "").trim();
      if (!name) flag("unnamedControls", el);
      if (mobile && cs.display !== "inline") { const r = el.getBoundingClientRect(); if (Math.min(r.width, r.height) < 44) flag("tapTargets", el); }
    }
  }
  // colour discipline: chromatic colours must sit in the four allowed hue buckets
  const hueOf = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return (h + 360) % 360; };
  // Dreniak red, navy, status green, and amber widened to take the attention orange.
  const ALLOWED = [[355, 16], [208, 16], [150, 20], [34, 22]];
  const near = (h, [c, w]) => { const d = Math.abs(h - c); return Math.min(d, 360 - d) <= w; };
  const buckets = new Set();
  for (const el of all) {
    const cs = getComputedStyle(el);
    for (const prop of [cs.color, cs.backgroundColor, cs.borderTopColor]) {
      const c = rgba(prop); if (c[3] < 0.5) continue;
      const chroma = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); const l = (Math.max(c[0], c[1], c[2]) + Math.min(c[0], c[1], c[2])) / 510;
      if (chroma > 40 && l > 0.12 && l < 0.88) {
        const h = hueOf(c); const idx = ALLOWED.findIndex((a) => near(h, a));
        if (idx < 0) flag("offHue", el); else buckets.add(idx);
      }
    }
  }
  out.hueExcess = Math.max(0, buckets.size - 4); // both divisions plus the two status hues
  // congestion gauge: phase threshold, measured above the fold inside <main>
  const main = document.querySelector("main,[role=main]") || document.body;
  const vh = window.innerHeight; const inFold = (el) => { const r = el.getBoundingClientRect(); return r.top < vh && r.bottom > 0; };
  const mainEls = [...main.querySelectorAll("*")].filter((e) => visible(e) && inFold(e));
  const controls = mainEls.filter((e) => e.matches("button,[role=button],a[href],input:not([type=hidden]),select,textarea,[role=tab],[role=radio]"));
  const boxes = mainEls.filter((e) => { const s = getComputedStyle(e); return (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none" && rgba(s.borderTopColor)[3] > 0.05 && e.matches("div,section,article,li,aside,details,fieldset")) || (s.boxShadow !== "none" && e.matches("div,section,article,li,aside")); });
  // Sizes within half a pixel of each other read as one size.
  const sizes = new Set(mainEls.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => Math.round(parseFloat(getComputedStyle(e).fontSize))));
  const primaries = controls.filter((e) => e.classList.contains("btn-primary"));
  out.congestControls = Math.max(0, controls.length - (mobile ? 12 : 30)); // the page sits beside the full side menu; Documents lists its libraries as chips
  out.congestBoxes = Math.max(0, boxes.length - (mobile ? 6 : 12)); // figure tiles plus panels
  out.congestFontSizes = Math.max(0, sizes.size - 10); // calm type scale, including figure values and money
  out.congestPrimary = Math.max(0, primaries.length - 1);
  out.omega = Object.values(out).filter((v) => typeof v === "number").reduce((a, b) => a + b, 0);
  out.tier = tier;
  return out;
}
