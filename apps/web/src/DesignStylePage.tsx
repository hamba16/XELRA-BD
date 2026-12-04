import { useEffect, useState } from "react";

export function DesignStylePage() {
  const [section, setSection] = useState<"corporate" | "engineering" | "asset">("corporate");
  const [glass, setGlass] = useState<"solid" | "frosted" | "refract">("solid");
  useEffect(() => {
    document.documentElement.dataset.section = section;
    document.documentElement.dataset.glass = glass;
  }, [section, glass]);
  return (
    <section className="matte" aria-labelledby="design-system-title">
      <h2 id="design-system-title">Working ledger style reference</h2>
      <p className="muted">Development-only design reference for palette, typography, matte content and glass chrome.</p>
      <div className="actions" aria-label="Style laboratory controls">
        {(["corporate", "engineering", "asset"] as const).map((value) => (
          <button key={value} className="btn btn-ghost" aria-pressed={section === value} onClick={() => setSection(value)}>
            {value}
          </button>
        ))}
        {(["solid", "frosted", "refract"] as const).map((value) => (
          <button key={value} className="btn btn-ghost" aria-pressed={glass === value} onClick={() => setGlass(value)}>
            {value}
          </button>
        ))}
      </div>
      <div className="style-lab-grid">
        <article className="matte"><p className="eyebrow">TYPOGRAPHY</p><h2>Clear operating text</h2><p>Inter is the local UI family. Text remains legible on matte and glass surfaces.</p></article>
        <article className="lg"><p className="eyebrow">GLASS CHROME</p><h2>Navigation layer</h2><button className="btn btn-primary">Primary action</button></article>
        <article className="matte"><p className="eyebrow">TABLE ROW</p><table><tbody><tr><td>Document number</td><td>Released</td></tr></tbody></table></article>
        <article className="matte"><p className="eyebrow">EMPTY STATE</p><h2>No items to show</h2><p className="muted">Create the first item or change the filters.</p><button className="btn btn-primary">Create item</button></article>
      </div>
    </section>
  );
}
