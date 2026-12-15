import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface WorkbenchTab<T extends string> {
  value: T;
  label: string;
  count?: number;
  status?: string;
  disabled?: boolean;
  retain?: boolean;
  content: ReactNode;
}

/** Manual activation keeps keyboard exploration from starting requests or abandoning a draft. */
export function WorkbenchTabs<T extends string>({ label, value, onChange, tabs, level = "workspace" }: {
  label: string; value: T; onChange: (value: T) => void; tabs: WorkbenchTab<T>[];
  level?: "workspace" | "panel";
}) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<T, HTMLButtonElement>());
  const focusWithin = useRef(false);
  const enabled = tabs.filter(tab => !tab.disabled);
  const active = enabled.find(tab => tab.value === value)?.value ?? enabled[0]?.value;
  const [focused, setFocused] = useState<T | undefined>(active);
  const focusValue = enabled.some(tab => tab.value === focused) ? focused : active;
  const [edges, setEdges] = useState({ left: false, right: false });
  const signature = tabs.map(tab => `${tab.value}:${tab.disabled}:${tab.count}:${tab.status}:${tab.label}`).join("|");
  const tabId = (key: T) => `${id}-tab-${encodeURIComponent(key)}`;
  const panelId = (key: T) => `${id}-panel-${encodeURIComponent(key)}`;

  const reveal = (key: T | undefined) => {
    const node = key === undefined ? undefined : buttons.current.get(key), parent = track.current;
    if (!node || !parent) return;
    const box = node.getBoundingClientRect(), viewport = parent.getBoundingClientRect();
    const left = viewport.left + 8, right = viewport.right - 8;
    const delta = box.left < left ? box.left - left : box.right > right ? box.right - right : 0;
    if (delta) parent.scrollBy({ left: delta, behavior: "instant" });
  };
  useLayoutEffect(() => {
    const parent = track.current;
    if (!parent) return;
    const measure = () => {
      const max = parent.scrollWidth - parent.clientWidth;
      const position = getComputedStyle(parent).direction === "rtl" ? max + parent.scrollLeft : parent.scrollLeft;
      const next = { left: position > 1, right: position < max - 1 };
      setEdges(previous => previous.left === next.left && previous.right === next.right ? previous : next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    for (const button of buttons.current.values()) observer.observe(button);
    parent.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => { observer.disconnect(); parent.removeEventListener("scroll", measure); };
  }, [signature]);
  useLayoutEffect(() => { setFocused(active); reveal(active); }, [active]);
  useLayoutEffect(() => {
    if (focusWithin.current && active !== undefined && !enabled.some(tab => tab.value === focused)) {
      buttons.current.get(active)?.focus({ preventScroll: true });
      reveal(active);
    }
  }, [signature, active]);
  // Resize can expose scroll controls, reducing the available track width.
  useLayoutEffect(() => { reveal(active); }, [edges.left || edges.right, signature]);

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, key: T) => {
    const index = enabled.findIndex(tab => tab.value === key);
    const rtl = track.current && getComputedStyle(track.current).direction === "rtl";
    const step = event.key === "ArrowRight" ? (rtl ? -1 : 1) : event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
    const next = event.key === "Home" ? enabled[0] : event.key === "End" ? enabled.at(-1)
      : step ? enabled[(index + step + enabled.length) % enabled.length] : undefined;
    if (!next) return;
    event.preventDefault();
    setFocused(next.value);
    buttons.current.get(next.value)?.focus({ preventScroll: true });
    reveal(next.value);
  };
  const scroll = (direction: number) => {
    const parent = track.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
    parent?.scrollBy({ left: direction * parent.clientWidth * .75, behavior: reduce ? "instant" : "smooth" });
  };
  if (!tabs.length) return null;
  return <div className={`workbench workbench-level-${level}`}>
    <div className="workbench-track" data-overflow={edges.left || edges.right}>
      <button type="button" className="workbench-scroll" hidden={!edges.left && !edges.right} disabled={!edges.left}
        aria-label={`Scroll ${label.toLowerCase()} tabs left`} onClick={() => scroll(-1)}><span aria-hidden="true">←</span></button>
      <div ref={track} className="workbench-tabs" role="tablist" aria-label={label} aria-orientation="horizontal"
        onBlur={event => { focusWithin.current = event.currentTarget.contains(event.relatedTarget); if (!focusWithin.current) setFocused(active); }}>
        {tabs.map(tab => <button key={tab.value} type="button" role="tab" id={tabId(tab.value)} aria-controls={panelId(tab.value)}
          aria-selected={active === tab.value} disabled={tab.disabled} tabIndex={!tab.disabled && focusValue === tab.value ? 0 : -1}
          ref={node => { if (node) buttons.current.set(tab.value, node); else buttons.current.delete(tab.value); }}
          onFocus={() => { focusWithin.current = true; setFocused(tab.value); reveal(tab.value); }} onKeyDown={event => onKey(event, tab.value)}
          onClick={() => onChange(tab.value)}>
          <span className="workbench-tab-label">{tab.label}</span>
          {tab.count !== undefined && <span className="workbench-count">{tab.count.toLocaleString("en-GB")}</span>}
          {tab.status && <span className="workbench-status">{tab.status}</span>}
        </button>)}
      </div>
      <button type="button" className="workbench-scroll" hidden={!edges.left && !edges.right} disabled={!edges.right}
        aria-label={`Scroll ${label.toLowerCase()} tabs right`} onClick={() => scroll(1)}><span aria-hidden="true">→</span></button>
    </div>
    {tabs.map(tab => <WorkbenchPanel key={tab.value} id={panelId(tab.value)} labelledBy={tabId(tab.value)} active={active === tab.value} disabled={tab.disabled} retain={tab.retain ?? true}>
      {tab.content}
    </WorkbenchPanel>)}
  </div>;
}

function WorkbenchPanel({ id, labelledBy, active, disabled, retain, children }: {
  id: string; labelledBy: string; active: boolean; disabled?: boolean; retain: boolean; children: ReactNode;
}) {
  const [visited, setVisited] = useState(active);
  useEffect(() => { if (disabled) setVisited(false); else if (active) setVisited(true); }, [active, disabled]);
  return <div id={id} role="tabpanel" aria-labelledby={labelledBy} tabIndex={0} hidden={!active} className="workbench-panel">
    {!disabled && (active || (retain && visited)) ? children : null}
  </div>;
}
