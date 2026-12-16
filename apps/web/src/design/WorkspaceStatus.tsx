import type { ReactNode } from "react";
import { DreniakArcs } from "./SectionScope";

export function WorkspaceStatus({ loading, title, description, actions }: {
  loading: boolean;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <main className="entry-page" aria-labelledby="workspace-status-title">
      <DreniakArcs />
      <section className="entry-panel">
        <div className="entry-brand">
          <img className="entry-symbol entry-symbol-dark" src="/brand/xelra/symbol-dark.svg" alt="" width="56" height="56" />
          <img className="entry-symbol entry-symbol-light" src="/brand/xelra/symbol-light.svg" alt="" width="56" height="56" />
          <span><strong>XELRA</strong><span>by Dreniak</span></span>
        </div>
        <p className="entry-kicker">Your workspace</p>
        <div role={loading ? "status" : "alert"} aria-live={loading ? "polite" : "assertive"} aria-atomic="true">
          <h1 id="workspace-status-title">{title}</h1>
          <p className="entry-description">{description}</p>
        </div>
        {loading && <div className="entry-loader" aria-hidden="true"><span /></div>}
        {actions && <div className="entry-actions">{actions}</div>}
        <p className="entry-foot">Live the Future.</p>
      </section>
    </main>
  );
}
