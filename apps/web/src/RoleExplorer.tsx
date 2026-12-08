import { useEffect, useRef, useState } from "react";
import { referenceProfiles, roleDefinitions, roleCatalogueNotice, type ReferenceProfile, type SampleDocument } from "./role-catalog";

function sampleDocument(profile: ReferenceProfile, document: SampleDocument): string {
  return ["SAMPLE ONLY — fictional reference material; no approval or release authority", "", `# ${document.title}`,
    `Profile: Sample ${profile.name}`, `Type: ${document.kind}`, `Illustrative status: ${document.status}`,
    `Visibility example: ${document.visibility}`, "", "## Purpose", profile.purpose, "", "## Assignment context",
    ...profile.sampleWorkspace.assignments.map(assignment => `${assignment.title} (${assignment.division})\n${assignment.context}`),
    "", "## Review checklist", ...profile.responsibilities.map(task => `- [ ] ${task}`), "", "## Evidence and decision",
    "[Attach verified evidence in an authorised live draft. This sample has no attachments, signatures or real decisions.]",
    "", "## Implementation boundary", profile.implementationBoundary, ""].join("\n");
}

function downloadSample(profile: ReferenceProfile, document: SampleDocument): void {
  const url = URL.createObjectURL(new Blob([sampleDocument(profile, document)], { type: "text/plain;charset=utf-8" }));
  const link = window.document.createElement("a");
  link.href = url; link.download = `sample-${profile.code}-document-${profile.sampleWorkspace.documents.indexOf(document) + 1}.txt`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SampleProfile({ profile, onExit }: { profile: ReferenceProfile; onExit: () => void }) {
  const [tab, setTab] = useState("Overview");
  const [completed, setCompleted] = useState<number[]>([]);
  const [documentIndex, setDocumentIndex] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const document = documentIndex === null ? undefined : profile.sampleWorkspace.documents[documentIndex];
  return <section className="workflow-stack sample-profile" aria-label={`Sample ${profile.name} workspace`}>
    <div className="notice sample-preview-banner">
      <div><h3 ref={heading} tabIndex={-1}>Sample preview · {profile.name}</h3><p>Fictional assignments and documents. Your signed-in account stays unchanged. Practice tasks are discarded when you leave this profile.</p></div>
      <div className="actions"><button onClick={() => { setCompleted([]); setDocumentIndex(null); setMessage("Sample reset. All practice tasks are open again."); }}>Reset sample</button><button onClick={onExit}>Exit preview</button></div>
    </div>
    <div className="actions" role="group" aria-label="Sample workspace sections">
      {["Overview", "Assignments", "Documents", "Permissions"].map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
    </div>
    {message && <p role="status">{message}</p>}
    {tab === "Overview" && <>
      <div className="sample-metrics">{profile.sampleWorkspace.metrics.map(metric => <article className="calm-panel" key={metric.label}><h3>{metric.label}</h3><strong>{metric.value}</strong><p>{metric.detail}</p></article>)}</div>
      <section className="calm-panel"><h3>Sample {profile.name}</h3><p>{profile.purpose}</p><dl className="sample-facts"><dt>Principal</dt><dd>{profile.principal}</dd><dt>Example divisions</dt><dd>{profile.divisions.join(", ") || "Unassigned"}</dd><dt>Role assignments</dt><dd>{profile.roleCodes.join(", ") || "No implemented role"}</dd><dt>Profile type</dt><dd>{profile.kind === "implemented" ? "Database role" : profile.kind === "composed" ? "Example job persona using existing roles" : "Planned role — no access granted"}</dd></dl></section>
      <section className="calm-panel"><h3>Responsibilities</h3><ul>{profile.responsibilities.map(item => <li key={item}>{item}</li>)}</ul></section>
      <section className="calm-panel"><h3>Current capability</h3><ul>{profile.capabilityNotes.map(item => <li key={item}>{item}</li>)}</ul><p>{profile.implementationBoundary}</p></section>
    </>}
    {tab === "Assignments" && <>
      {profile.sampleWorkspace.assignments.map(assignment => <article className="calm-panel" key={assignment.title}><p className="eyebrow">Sample assignment · {assignment.division}</p><h3>{assignment.title}</h3><p>{assignment.context}</p><p>Roles: {assignment.roleCodes.join(", ") || "None — planning only"}</p></article>)}
      <section className="calm-panel"><h3>Practice task checklist</h3><p>Mark tasks to explore the workflow. These are browser-only demonstrations.</p>
        <ul className="sample-task-list">{profile.responsibilities.map((task, index) => <li key={task}><label className="check-row"><input type="checkbox" checked={completed.includes(index)} onChange={() => setCompleted(current => current.includes(index) ? current.filter(id => id !== index) : [...current, index])} />{task}<span>{completed.includes(index) ? "Done in sample" : "Open in sample"}</span></label></li>)}</ul>
        <p role="status">{completed.length} of {profile.responsibilities.length} sample tasks complete</p>
      </section>
    </>}
    {tab === "Documents" && <>
      <p>These locally generated outlines demonstrate the profile’s document context. They contain no private files.</p>
      <div className="document-grid">{profile.sampleWorkspace.documents.map((item, index) => <article className="document-card" key={item.title}><p className="eyebrow">Sample · {item.kind} · {item.status.replaceAll("_", " ")}</p><h3>{item.title}</h3><p>{item.visibility}</p><div className="actions"><button onClick={() => setDocumentIndex(index)} aria-pressed={documentIndex === index}>Read sample {index + 1}</button><button onClick={() => downloadSample(profile, item)}>Download sample {index + 1}</button></div></article>)}</div>
      {document && <section className="calm-panel" aria-label="Sample document reader"><div className="section-heading"><h3>{document.title}</h3><button onClick={() => setDocumentIndex(null)}>Close sample document</button></div><pre className="sample-document-text">{sampleDocument(profile, document)}</pre></section>}
    </>}
    {tab === "Permissions" && <section className="calm-panel"><h3>Role permission reference</h3><p>These are seeded role bundles. Active assignments, delegation, expiry, project membership and database policies determine real access.</p>
      {profile.permissions.length ? <div className="table-wrap" role="region" aria-label="Sample role permissions" tabIndex={0}><table><thead><tr><th>Permission</th><th>Scope</th></tr></thead><tbody>{profile.permissions.map(permission => <tr key={`${permission.code}:${permission.scope}`}><td>{permission.code}</td><td>{permission.scope}</td></tr>)}</tbody></table></div> : <p>No static role permissions. Any project membership or delegation must be granted and checked separately.</p>}
    </section>}
  </section>;
}

/** Standalone reference UI: deliberately has no auth, Backend, queue or live-data dependency. */
export default function RoleExplorer({ onExit }: { onExit: () => void }) {
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("all");
  const [selected, setSelected] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const entered = useRef(false);
  useEffect(() => { if (selected) entered.current = true; else if (entered.current) heading.current?.focus(); }, [selected]);
  const profiles = referenceProfiles.filter(profile => (division === "all" || profile.divisions.some(value => value === division)) && `${profile.name} ${profile.code} ${profile.purpose} ${profile.roleCodes.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const profile = referenceProfiles.find(item => item.code === selected);
  return <div className="workflow-stack role-explorer" data-sample-workspace="true">
    <div className="section-heading"><div><h2 ref={heading} tabIndex={-1}>View as · Sample roles</h2><p>Explore every role without creating accounts or waiting for a first login.</p></div><button onClick={onExit}>Return to my workspace</button></div>
    <p className="muted">{roleCatalogueNotice}</p>
    <div className="form-grid"><label>Search profiles<input type="search" value={query} maxLength={200} onChange={event => setQuery(event.target.value)} /></label><label>Sample division<select value={division} onChange={event => setDivision(event.target.value)}><option value="all">All divisions</option><option value="ENG">Engineering</option><option value="AMG">Asset Management</option><option value="COR">Corporate</option></select></label><label>Preview profile<select value={selected} onChange={event => setSelected(event.target.value)}><option value="">Choose a sample profile</option>{referenceProfiles.map(item => <option key={item.code} value={item.code}>Sample {item.name}{item.kind === "planned" ? " (planned)" : ""}</option>)}</select></label></div>
    {profile ? <SampleProfile key={profile.code} profile={profile} onExit={() => setSelected("")} /> : <>
      <p role="status">{profiles.length} reference profiles · {roleDefinitions.length} database roles covered</p>
      <div className="sample-profile-grid">{profiles.map(item => <article className="calm-panel" key={item.code}><p className="eyebrow">{item.divisions.join(" / ")} · {item.kind}</p><h3>Sample {item.name}</h3><p>{item.purpose}</p><p>{item.roleCodes.join(", ") || "No role assigned"}</p><button onClick={() => setSelected(item.code)}>Preview {item.name}</button></article>)}</div>
      {!profiles.length && <p>No profiles match these filters. Try another search or division.</p>}
    </>}
  </div>;
}
