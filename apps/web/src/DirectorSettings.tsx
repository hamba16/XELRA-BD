import { Suspense, lazy, useState } from "react";
import type { Backend, Snapshot } from "./data";

/* Director-only settings (Master Plan section 6 and blueprint section 6.10). The spending ladder is the one implemented by
   fin.expense_ladder: thresholds in UGX before scaling by fin.settings.spend_scale, which Directors will set once the
   client supplies it. "Approve all safe" and setting cover from XELRA are not built yet; the sections say so plainly. */
const CountrySettings = lazy(() => import("./CountrySettings"));
const AuditPanel = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.AuditPanel })));

const LADDER: [string, string, string][] = [
  ["Up to UGX 100,000", "Petty cash with a receipt", "Line manager notified"],
  ["UGX 100,001 – 1,000,000", "Line manager, then Finance Officer", "Finance Officer reviews"],
  ["UGX 1,000,001 – 5,000,000", "Department head, then Finance Manager", ""],
  ["Above UGX 5,000,000", "Central Director with Finance Manager", ""],
];

const isDirector = (data: Snapshot) => data.profile.permissions.includes("view.combined") || data.profile.permissions.includes("expense.depthead");
export const settingsNav = (data: Snapshot, countryManage = false): [string, string][] => [
  ...(isDirector(data) ? [["#settings-approvals", "Approvals and delegation"] as [string, string]] : []),
  ["#settings-notifications", "Notifications"],
  ...(countryManage ? [["#settings-countries", "Countries and Primitives"] as [string, string]] : []),
  ...(data.profile.permissions.includes("audit.read") ? [["#settings-company", "Company controls"] as [string, string]] : []),
];

export default function MoreSettings({ backend, data, section, onChanged }: { backend: Backend; data: Snapshot; section: string; onChanged: () => void }) {
  const auditor = data.profile.permissions.includes("audit.read");
  return <>
    {isDirector(data) && <section id="settings-approvals" className="settings-card" hidden={section !== "#settings-approvals"}>
      <div className="settings-section-copy">
        <p className="eyebrow">Directors</p>
        <h2>Approvals and delegation</h2>
        <p>Who approves what, and who covers when you are away.</p>
      </div>
      <div className="settings-controls director-settings">
        <h3>Spending ladder</h3>
        <ul className="calm-list">{LADDER.map(([band, route, note]) => <li key={band}><span><strong>{band}</strong>{note && <small>{note}</small>}</span><span className="calm-meta">{route}</span></li>)}
          <li><span><strong>Scale factor</strong><small>Multiplies every threshold</small></span><span className="calm-meta">1 · to be confirmed by the client</span></li>
        </ul>
        <p className="calm-empty">Purchases also need two quotes, a purchase order from the department lead and one Director's confirmation.</p>
        <h3>Approve all safe</h3>
        <p className="calm-empty">Approve in one tap only the items that match rules you set, with a list of what was approved and undo for ten minutes. The rules screen is not built yet.</p>
        <h3>Cover when you are away</h3>
        <ul className="calm-list">
          <li><span><strong>Engineering</strong></span><span className="calm-meta">Pro-Consultant (standing delegate)</span></li>
          <li><span><strong>Cover approvals</strong></span><span className="calm-meta">Expire after 5 days, then reroute</span></li>
        </ul>
        <p className="calm-empty">Setting your own cover from XELRA is not connected yet.</p>
      </div>
    </section>}
    <section id="settings-notifications" className="settings-card" hidden={section !== "#settings-notifications"}>
      <div className="settings-section-copy">
        <p className="eyebrow">Everyone</p>
        <h2>Notifications</h2>
        <p>How XELRA reaches you.</p>
      </div>
      <div className="settings-controls director-settings">
        {data.country && <TimeZoneSettings key={`${data.profile.id}:${data.country.viewer_time_zone}`} backend={backend} value={data.country.viewer_time_zone} readOnly={!!data.profile.impersonation?.active} onChanged={onChanged} />}
        <ul className="calm-list">
          <li><span><strong>Quiet time</strong><small>Notifications pause, in your own time zone</small></span><span className="calm-meta">12:30 – 1:00 pm</span></li>
          <li><span><strong>Email</strong><small>Replies and decisions happen inside XELRA</small></span><span className="calm-meta">A link only</span></li>
        </ul>
      </div>
    </section>
    {data.country?.can_manage && <div hidden={section !== "#settings-countries"}><Suspense fallback={<p role="status">Loading country settings…</p>}><CountrySettings backend={backend} profileId={data.profile.id} /></Suspense></div>}
    {auditor && <section id="settings-company" className="settings-card" hidden={section !== "#settings-company"}>
      <div className="settings-section-copy">
        <p className="eyebrow">Directors</p>
        <h2>Company controls</h2>
        <p>The tamper-evident audit trail of sensitive events.</p>
      </div>
      <div className="settings-controls director-settings">
        <AuditOnDemand backend={backend} data={data} />
      </div>
    </section>}
  </>;
}

/** The audit trail loads only when opened, so Settings stays quiet. */
function AuditOnDemand({ backend, data }: { backend: Backend; data: Snapshot }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className="calm-link" onClick={() => setOpen(true)}>Open audit trail →</button>;
  return <Suspense fallback={<p>Loading audit verification…</p>}><AuditPanel backend={backend} data={data} onChanged={() => {}} /></Suspense>;
}

function TimeZoneSettings({ backend, value, readOnly, onChanged }: { backend: Backend; value: string; readOnly: boolean; onChanged: () => void }) {
  const [zone, setZone] = useState(value), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const zones = [...new Set([value, ...Intl.supportedValuesOf('timeZone'), 'Africa/Kampala', 'Africa/Nairobi', 'Europe/London', 'UTC'])].sort();
  return <form className="country-assignment" aria-label="Notification time zone" onSubmit={async event => {
    event.preventDefault(); if (busy || readOnly) return;
    setBusy(true); setError('');
    try { await backend.rpc('save_viewer_time_zone', { p_time_zone: zone }); onChanged(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Time zone could not be saved.'); }
    finally { setBusy(false); }
  }}>
    <label>Your time zone<select disabled={busy || readOnly} value={zone} onChange={event => setZone(event.target.value)}>{zones.map(item => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}</select></label>
    <button disabled={busy || readOnly || zone === value}>{busy ? 'Saving…' : 'Save time zone'}</button>
    <small>Dates and quiet-time delivery use this zone. The Region filter does not change it.</small>
    {error && <p className="notice error" role="alert">{error}</p>}
  </form>;
}
