import type { ReactNode } from "react";
import { CountUp } from "./Animate";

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

export function Panel({ id, title, action, quiet = false, className = "", children }: {
  id: string; title: ReactNode; action?: ReactNode; quiet?: boolean; className?: string; children?: ReactNode;
}) {
  return <section className={`calm-panel${quiet ? " is-quiet" : ""}${className ? ` ${className}` : ""}`} aria-labelledby={id}>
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
