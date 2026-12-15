import type { ComponentPropsWithRef, ReactNode } from "react";
import { CountUp } from "./Animate";

export type PageFamily = "overview" | "collection" | "detail" | "workflow" | "reader";
type FamilySlots = ComponentPropsWithRef<"section"> & {
  heading?: ReactNode; filters?: ReactNode; tabs?: ReactNode; kpis?: ReactNode;
  aside?: ReactNode; actions?: ReactNode; pagination?: ReactNode; status?: ReactNode;
};
function Family({ kind, heading, filters, tabs, kpis, aside, actions, pagination, status, children, className = "", ...props }: FamilySlots & { kind: PageFamily }) {
  const Frame = kind === "detail" ? "aside" : "section";
  return <Frame {...props} className={`family family-${kind} ${className}`} data-family={kind}>
    {heading && <header className="family-header">{heading}{actions}</header>}
    {status}{kpis && <div className="family-kpis">{kpis}</div>}
    {filters && <div className="family-filters">{filters}</div>}{tabs}
    {aside ? <div className="family-columns"><div className="family-body">{children}</div><aside className="family-aside">{aside}</aside></div> : children}
    {!heading && actions}{pagination}
  </Frame>;
}
export function Overview(props: FamilySlots) { return <Family {...props} kind="overview" />; }
export function Collection(props: FamilySlots) { return <Family {...props} kind="collection" />; }
export function Detail(props: FamilySlots) { return <Family {...props} kind="detail" />; }
export function Workflow(props: FamilySlots) { return <Family {...props} kind="workflow" />; }
export function Reader({ toolbar, thumbnails, detail, children, ...props }: FamilySlots & { toolbar?: ReactNode; thumbnails?: ReactNode; detail?: ReactNode }) {
  return <Family {...props} kind="reader" heading={toolbar ?? props.heading} aside={detail ?? props.aside}>
    <div className="reader-layout">{thumbnails}<div className="reader-table">{children}</div></div>
  </Family>;
}
export function PageLayout({ kind, ...props }: FamilySlots & { kind: PageFamily }) {
  const Component = { overview: Overview, collection: Collection, detail: Detail, workflow: Workflow, reader: Reader }[kind];
  return <Component {...props} />;
}

/* Shared pieces for the side-menu pages, so every page opens the same way:
   a row of key figures, then calm panels. Red and navy appear only where something belongs to a division. */

export interface Figure { label: string; value: ReactNode; alert?: boolean }

export function FigureRow({ items, label = "Key figures" }: { items: Figure[]; label?: string }) {
  return <section className="figure-row" aria-label={label}>
    {items.map(item => <div key={item.label} className={`figure-tile${item.alert ? " is-alert" : ""}`}>
      <p>{item.label}</p><strong><CountUp value={item.value} /></strong>
    </div>)}
  </section>;
}

export function Panel({ id, title, action, quiet = false, solid = false, className = "", children }: {
  id: string; title: ReactNode; action?: ReactNode; quiet?: boolean; solid?: boolean; className?: string; children?: ReactNode;
}) {
  return <section className={`${solid ? "workbench-surface" : "calm-panel"}${quiet ? " is-quiet" : ""}${className ? ` ${className}` : ""}`} aria-labelledby={id}>
    <header className="calm-panel-head"><h2 id={id}>{title}</h2>{action}</header>
    {children}
  </section>;
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (value: T) => void;
}) {
  return <div className="calm-segmented" role="group" aria-label={label}>
    {options.map(([id, text]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>;
}

export function Chip({ tone = "neutral", children }: { tone?: "neutral" | "ok" | "warn" | "bad" | "eng" | "amg"; children: ReactNode }) {
  return <span className={`calm-chip is-${tone}`}>{children}</span>;
}

export const DIVISION_TONE: Record<string, "eng" | "amg" | "neutral"> = { ENG: "eng", AMG: "amg", COR: "neutral" };
export const DIVISION_NAME: Record<string, string> = { ENG: "Engineering", AMG: "Asset Management", COR: "Company" };
export const ugxShort = (n: number) => `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : Math.round(n).toLocaleString("en-GB")}`;
export const dayMonth = (value: string) => {
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : value;
};
export const daysFromToday = (value?: unknown) => {
  if (!value) return null;
  const date = new Date(String(value).length === 10 ? `${value}T00:00:00` : String(value));
  if (!Number.isFinite(date.getTime())) return null;
  return Math.round((date.getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
};
