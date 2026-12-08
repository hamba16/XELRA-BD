import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Backend, Profile } from "./data";
import { useCountryContext, formatViewerDate } from "./CountryContext";
import { COUNTRY_META, isCountryCode } from "./country";
import { EmptyState, type EmptyStateProps } from './design/EmptyState';

export interface Field {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "textarea";
  options?: { value: string; label: string }[];
  required?: boolean;
  value?: string;
  min?: number;
  max?: number;
  step?: string;
}
export type Values = Record<string, string>;
export type Row = Record<string, unknown>;
export const text = (value: unknown): string => value == null ? "—" : String(value);
export const options = (values: string[]) => values.map(value => ({ value, label: value.replaceAll("_", " ").replace(/^./, letter => letter.toUpperCase()) }));
export function DivisionField(profile: Profile): Field {
  const allowed = profile.permissions.includes("view.combined") ? ["ENG", "AMG", "COR"] : profile.divisions;
  return { name: "p_division", label: "Division", options: options(allowed), required: true };
}
export function useRpc<T>(backend: Backend, name: string, args: Record<string, unknown> = {}) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState(""), [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const serialized = JSON.stringify(args);
  useEffect(() => {
    let current = true;
    setLoading(true); setError(""); setData(null);
    backend.rpc(name, JSON.parse(serialized)).then(result => { if (current) setData(result as T); })
      .catch((e: Error) => { if (current) setError(e.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [backend, name, serialized, revision]);
  return { data, error, loading, reload: () => setRevision(n => n + 1) };
}
export function LoadingState({ label = "Loading records…" }: { label?: string }) {
  return <div className="loading-state" role="status"><span>{label}</span><div className="loading-lines" aria-hidden="true"><i /><i /><i /></div></div>;
}
export function LoadState({ loading, error, reload }: { loading: boolean; error: string; reload?: () => void }) {
  return <>{loading && <LoadingState />}{error && <div className="notice error"><p role="alert">{error}</p>{reload && <button type="button" onClick={reload}>Try again</button>}</div>}</>;
}
export function RpcForm({ backend, profile, name, title, fields, build, onSaved, submit = "Save changes", initialKey = "", children }: {
  backend: Backend; profile: Profile; name: string; title: string; fields: Field[];
  build?: (values: Values) => Record<string, unknown>; onSaved: () => void; submit?: string; initialKey?: string; children?: ReactNode;
}) {
  const key = `xelra-form:${profile.id}:${name}:${initialKey}`;
  const formId = useId();
  const completed = useRef(false);
  const defaults = () => Object.fromEntries(fields.map(f => [f.name, f.value ?? f.options?.[0]?.value ?? ""]));
  const [values, setValues] = useState<Values>(() => {
    try { return { ...defaults(), ...JSON.parse(sessionStorage.getItem(key) || "{}") }; } catch { return defaults(); }
  });
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [saved, setSaved] = useState("");
  const [invalid, setInvalid] = useState<Record<string, string>>({});
  useEffect(() => {
    if (completed.current) { completed.current = false; return; }
    try { sessionStorage.setItem(key, JSON.stringify(values)); setSaved("Draft saved in this tab"); }
    catch { setSaved("Draft could not be saved. Keep this form open."); }
  }, [key, values]);
  return <form className="form-panel" aria-labelledby={`${formId}-title`} aria-busy={busy} onInvalid={event => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;
    setInvalid(current => ({ ...current, [control.name]: control.validationMessage }));
  }} onChange={event => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;
    setInvalid(current => ({ ...current, [control.name]: "" }));
    setError("");
  }} onSubmit={async event => {
    event.preventDefault(); if (busy) return; setBusy(true); setError("");
    try {
      await backend.rpc(name, build ? build(values) : Object.fromEntries(fields.map(f => [f.name, values[f.name] === "" ? null : f.type === "number" ? Number(values[f.name]) : values[f.name]])));
      sessionStorage.removeItem(key); completed.current = true; setValues(defaults()); setSaved("Changes saved."); setInvalid({}); onSaved();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }}>
    <h3 id={`${formId}-title`}>{title}</h3><p className="form-hint">Fields marked <span aria-hidden="true">*</span> are required.</p><div className="form-grid">
      {fields.map(field => <label key={field.name}><span>{field.label}{field.required && <span className="required-mark" aria-hidden="true"> *</span>}</span>
        {field.options ? <select name={field.name} aria-label={field.label} aria-invalid={!!invalid[field.name]} aria-describedby={invalid[field.name] ? `${formId}-${field.name}-error` : undefined} value={values[field.name] || ""} required={field.required} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))}>
          {!field.required && <option value="">None</option>}{field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select> : field.type === "textarea" ? <textarea name={field.name} aria-label={field.label} aria-invalid={!!invalid[field.name]} aria-describedby={invalid[field.name] ? `${formId}-${field.name}-error` : undefined} rows={4} maxLength={8000} required={field.required} value={values[field.name] || ""} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} />
          : <input name={field.name} aria-label={field.label} aria-invalid={!!invalid[field.name]} aria-describedby={invalid[field.name] ? `${formId}-${field.name}-error` : undefined} type={field.type || "text"} maxLength={field.type === "text" || !field.type ? 200 : undefined} min={field.min} max={field.max} step={field.step} required={field.required} value={values[field.name] || ""} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} />}
        {invalid[field.name] && <span className="field-error" id={`${formId}-${field.name}-error`}>{invalid[field.name]}</span>}
      </label>)}
    </div>{children}
    {error && <p role="alert" className="notice error">{error}</p>}
    <div className="actions"><button className="primary" disabled={busy}>{busy ? "Saving…" : submit}</button><small role="status">{saved}</small></div>
  </form>;
}
export function Action({ backend, name, args, children, onDone }: { backend: Backend; name: string; args: Record<string, unknown>; children: ReactNode; onDone: () => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <span className="workflow-action"><button disabled={busy} onClick={async () => {
    if (busy) return; setBusy(true); setError("");
    try { await backend.rpc(name, args); onDone(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }}>{busy ? "Saving…" : children}</button>{error && <span role="alert" className="error">{error}</span>}</span>;
}
export function Records({ rows, columns, onSelect, label = "Records", state, empty }: { rows: Row[]; columns: [string, string][]; onSelect?: (row: Row) => void; label?: string; state?: { loading: boolean; error: string }; empty?: EmptyStateProps }) {
  const [selected, setSelected] = useState<string | null>(null);
  const { timeZone } = useCountryContext();
  const display = (key: string, value: unknown) => key === "country_code" ? isCountryCode(value) ? COUNTRY_META[value].name : "Unassigned" : typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) ? formatViewerDate(value, timeZone) : text(value);
  if (state?.loading || state?.error) return null;
  return rows.length ? <div className="table-wrap responsive-records" tabIndex={0} role="region" aria-label={label} onKeyDown={e => {
    if (!["j", "k"].includes(e.key) || e.target instanceof HTMLInputElement) return;
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("tbody button")];
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[Math.max(0, Math.min(buttons.length - 1, current + (e.key === "j" ? 1 : -1)))]?.focus(); e.preventDefault();
  }}><table role="table"><thead><tr role="row">{columns.map(([key, title]) => <th className={/ugx|progress|quantity|units|^seq$/.test(key) ? 'num' : undefined} scope="col" role="columnheader" key={key}>{title}</th>)}</tr></thead><tbody role="rowgroup">
    {rows.map((row, index) => <tr role="row" data-selected={selected === String(row.id ?? row.code ?? index)} key={String(row.id ?? row.code ?? index)}>{columns.map(([key, title], col) => <td className={/ugx|progress|quantity|units|^seq$/.test(key) ? 'num' : undefined} role="cell" key={key}><span className="mobile-cell-label" aria-hidden="true">{title}</span><span className="record-value">{col === 0 && onSelect ? <button onClick={() => { setSelected(String(row.id ?? row.code ?? index)); onSelect(row); }}>{text(row[key])}</button> : display(key, row[key])}</span></td>)}</tr>)}
  </tbody></table></div> : <EmptyState {...(empty || { title: 'No records in this view.', body: 'Check filters or add a record using the actions in this workspace.' })} />;
}
export function Timeline({ events }: { events: Row[] }) {
  const { timeZone } = useCountryContext();
  return <section><h3>History</h3><ol className="workflow-timeline">{events.map((event, i) => <li key={i}><strong>{text(event.action).replaceAll(".", " ")}</strong> · {formatViewerDate(String(event.at), timeZone)}{event.actor ? ` · ${text(event.actor)}` : ""}</li>)}</ol></section>;
}
