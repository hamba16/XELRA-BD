import type { ReactNode } from "react";

/* The coloured band that opens every main page (the treatment first used on Asset Management).
   Tone follows the division being viewed: company (both divisions) uses the Dreniak red-to-indigo blend,
   engineering is red with ruled lines, asset is indigo with arcs. Stats sit in frosted glass tiles. */

export type HeroTone = "company" | "engineering" | "asset";
export interface HeroStat { label: string; value: ReactNode; hint?: string }

export function PageHero({ tone, eyebrow, title, subtitle, stats = [], onRefresh, refreshing = false, className = "", quiet = false, children }: {
  tone: HeroTone; eyebrow: string; title: string; subtitle?: string; stats?: HeroStat[];
  onRefresh?: () => void; refreshing?: boolean; className?: string; children?: ReactNode;
  /** Figures only: the page title stays for screen readers but no heading or description is shown. */
  quiet?: boolean;
}) {
  return <section className={`x-hero is-${tone}${stats.length ? "" : " no-stats"}${quiet ? " is-quiet" : ""} ${className}`.trim()} aria-label={`${title} overview`}>
    {quiet ? <h1 className="visually-hidden">{title}</h1> : <div className="x-hero-copy">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {subtitle && <p className="x-hero-sub">{subtitle}</p>}
      {children}
    </div>}
    {stats.length > 0 && <dl className="x-hero-stats">
      {stats.map(s => <div key={s.label}><dt>{s.label}</dt><dd><span className="x-hero-value">{s.value}</span>{s.hint && <small>{s.hint}</small>}</dd></div>)}
    </dl>}
    {onRefresh && <RefreshButton onClick={onRefresh} busy={refreshing} />}
  </section>;
}

export function RefreshButton({ onClick, busy = false }: { onClick: () => void; busy?: boolean }) {
  return <button type="button" className={`icon-refresh${busy ? " is-busy" : ""}`} aria-label="Refresh" title="Refresh" onClick={onClick} disabled={busy}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" />
    </svg>
  </button>;
}

export const ugxShort = (n: number) =>
  `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : Math.round(n).toLocaleString("en-GB")}`;
