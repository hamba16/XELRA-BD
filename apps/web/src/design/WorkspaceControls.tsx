import { useEffect, useRef, type ReactNode } from "react";

export function WorkspaceControls({ label, page, children }: { label: string; page: string; children: ReactNode }) {
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => { root.current?.removeAttribute("open"); }, [page]);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        root.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  return <details ref={root} className="workspace-controls" onKeyDown={event => {
    if (event.key === "Escape" && root.current?.open) {
      event.preventDefault();
      root.current.open = false;
      root.current.querySelector("summary")?.focus();
    }
  }} onBlur={event => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget))
      event.currentTarget.open = false;
  }}>
    <summary aria-label={`Workspace controls: ${label}`} title={label}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 17h16M8 4v6M16 14v6" /></svg>
      <span className="workspace-context-label">{label}</span>
      <svg className="workspace-context-chevron" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
    </summary>
    <div className="workspace-controls-panel" role="group" aria-label="Workspace context">
      {children}
    </div>
  </details>;
}
