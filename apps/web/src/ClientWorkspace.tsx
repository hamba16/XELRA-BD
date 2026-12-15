import { useState, type ReactNode } from 'react';
import type { Backend, Snapshot } from './data';
import ContextDocuments from './ContextDocuments';
import { Action, DivisionField, LoadState, Records, RpcForm, useRpc, type Row } from './workflow-ui';
import { CountryChip } from './CountryControls';
import { formatLegacyUgx } from './money';
import { openWorkspace } from './workspace-links';
import DeliveryWork from './DeliveryWork';
import { WorkbenchTabs } from './design/WorkbenchTabs';

type Props = { backend: Backend; data: Snapshot; onChanged: () => void };
type Client = { id: string; name: string; division: string; owner_id: string | null; owner_name: string | null; notes: string; version: number; projects: { code: string; title: string; status: string; progress: number; country_code: string | null; overdue_milestones: number; last_update: string | null }[] };
const people = (data: Snapshot) => data.people.filter(p => p.principal === 'staff' && p.status === 'active').map(p => ({ value: p.id, label: p.full_name }));

export function ClientPortfolio({ backend, data, onChanged }: Props) {
 const [specificClient, setSpecificClient] = useState(() => new URLSearchParams(location.search).get('client'));
 const [search, setSearch] = useState(''), [division, setDivision] = useState(''), [offset, setOffset] = useState(0), [selected, setSelected] = useState<Client | null>(null), [creating, setCreating] = useState(false), [newId, setNewId] = useState(() => crypto.randomUUID());
 const list = useRpc<{ items: Client[]; has_more: boolean }>(backend, 'client_portfolio', { p_search: search, p_division: division || null, p_country: data.region || null, p_offset: offset, p_client: specificClient });
 const readOnly = Boolean(data.profile.impersonation?.active);
 return <section className="workflow-stack"><header className="actions"><h2>Client portfolio</h2>{!readOnly && <button type="button" onClick={() => { setSelected(null); setCreating(value => !value); }}>New client relationship</button>}</header>
  <p>Client relationships in your authorised divisions. Open a project to review its milestones, deliverables and client requests.</p>
  {specificClient && <button type="button" onClick={() => { setSpecificClient(null); history.replaceState({}, '', '/projects?view=clients'); }}>Show all permitted clients</button>}
  <div className="form-grid"><label>Find a client<input type="search" value={search} onChange={e => { setSearch(e.target.value); setOffset(0); }} maxLength={200} /></label><label>Client division<select value={division} onChange={e => { setDivision(e.target.value); setOffset(0); }}><option value="">All permitted divisions</option>{(data.profile.permissions.includes('view.combined') ? ['ENG','AMG'] : data.profile.divisions.filter(d => d !== 'COR')).map(d => <option key={d} value={d}>{d === 'ENG' ? 'Engineering' : 'Asset Management'}</option>)}</select></label></div>
  <LoadState {...list} />
  {list.data?.items.map(client => <article className="calm-panel" key={client.id}><header className="actions"><h3>{client.name}</h3><span>{client.division} · {client.owner_name || 'Owner not assigned'}</span>{!readOnly && <button type="button" onClick={() => { setSelected(client); setCreating(false); }}>Edit relationship</button>}</header>
   <p>{client.projects.length} project{client.projects.length === 1 ? '' : 's'} in this view</p>
   {client.projects.map(project => <div className="context-document" key={project.code}><a href={`/projects?project=${project.code}`} onClick={e => { e.preventDefault(); openWorkspace(`/projects?project=${project.code}`); }}>{project.code} · {project.title}</a><p>{project.status} · {project.progress}% recorded progress · <CountryChip country={project.country_code as 'UG' | 'KE' | 'GB' | null} /></p><p>{project.overdue_milestones} overdue milestones · {project.last_update ? `Last update ${new Date(project.last_update).toLocaleDateString('en-GB')}` : 'No project update recorded'}</p></div>)}
   {!client.projects.length && <p>Assign projects to this client from Project details → Client relationship and owner.</p>}
  </article>)}
  {!list.loading && !list.error && !list.data?.items.length && <p>No client relationships match this view.</p>}
  <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Previous clients</button><button disabled={!list.data?.has_more} onClick={() => setOffset(value => value + 50)}>Next clients</button></div>
  {!readOnly && (creating || selected) && <RpcForm key={selected ? `${selected.id}:${selected.version}` : newId} backend={backend} profile={data.profile} name="save_client_account" initialKey={selected?.id || newId} title={selected ? 'Edit client relationship' : 'New client relationship'} fields={[
   { ...DivisionField(data.profile), value: selected?.division || data.profile.divisions.find(d => d !== 'COR') }, { name: 'p_name', label: 'Client name', required: true, value: selected?.name },
   { name: 'p_owner', label: 'Relationship owner', options: people(data), value: selected?.owner_id || '' }, { name: 'p_notes', label: 'Internal relationship notes', type: 'textarea', value: selected?.notes },
  ]} build={v => ({ ...v, p_owner: v.p_owner || null, p_id: selected?.id || newId, p_version: selected?.version || 0 })} onSaved={() => { setSelected(null); setCreating(false); setNewId(crypto.randomUUID()); list.reload(); onChanged(); }} />}
 </section>;
}

export function ClientDashboard({ backend, data, onChanged, discussion }: Props & { discussion: (project: string) => ReactNode }) {
 const linked = new URLSearchParams(location.search).get('project');
 const [selected, setSelected] = useState(linked || ''), [projectOffset, setProjectOffset] = useState(0);
 const [section, setSection] = useState(new URLSearchParams(location.search).has('work') ? 'work' : 'overview');
 const projects = useRpc<{ items: Snapshot['projects']; has_more: boolean }>(backend, 'client_project_page', { p_offset: projectOffset });
 const visible = projects.data?.items || [];
 const active = selected || visible[0]?.code || '';
 const sections = [['overview','Overview'],['documents','Documents'],['work','Requests and work'],['invoices','Invoices'],['messages','Messages']];
 return <section className="workflow-stack"><h2>Your project overview</h2>
  <LoadState {...projects} />
  {active ? <><label>Your project<select aria-label="Your project" value={active} onChange={e => { setSelected(e.target.value); history.replaceState({}, '', `/projects?project=${encodeURIComponent(e.target.value)}`); }}>{visible.map(p => <option key={p.code} value={p.code}>{p.code} · {p.title}</option>)}{selected && !visible.some(p => p.code === selected) && <option value={selected}>{selected}</option>}</select></label>
   {(projectOffset > 0 || projects.data?.has_more) && <div className="actions"><button disabled={!projectOffset} onClick={() => { setProjectOffset(value => value - 50); setSelected(''); }}>Previous projects</button><button disabled={!projects.data?.has_more} onClick={() => { setProjectOffset(value => value + 50); setSelected(''); }}>Next projects</button></div>}
   <WorkbenchTabs key={`${data.profile.id}:${active}`} level="panel" label="Client project sections" value={section} onChange={setSection} tabs={sections.map(([value, label]) => ({
    value, label, retain: false, content: value === 'messages' ? discussion(active) : <ProjectDelivery backend={backend} data={data} project={active} section={value} onChanged={onChanged} />,
   }))} /></>
   : !projects.loading && !projects.error && <div className="empty"><h3>No published project is available yet.</h3><p>Your project appears once Dreniak has confirmed your membership, published the project and recorded the required payment. Contact your project team or use Helpdesk if you expected access.</p></div>}
 </section>;
}

interface DeliveryProject { project: { code: string; title: string; division: string; status: string; progress: number; version: number; owner_name: string | null; owner_id?: string; client_name: string | null; client_id?: string; published?: boolean; payment_recorded?: boolean }; can_manage: boolean; can_finance: boolean; internal: boolean; updates: Row[]; milestones: Row[] }
export function ProjectDelivery({ backend, data, project, onChanged, section = 'all' }: Props & { project: string; section?: string }) {
 const [offset, setOffset] = useState(0), [updateId, setUpdateId] = useState(() => crypto.randomUUID());
 const detail = useRpc<DeliveryProject>(backend, 'delivery_project', { p_project: project, p_offset: offset });
 const p = detail.data?.project, readOnly = Boolean(data.profile.impersonation?.active);
 const refresh = () => { detail.reload(); onChanged(); };
 return <section className="workflow-stack"><LoadState {...detail} />{p && <>
  {data.profile.principal === 'client' && section === 'overview' && <section className="calm-panel"><h2>{p.title}</h2><p>{p.code} · {p.status} · {p.progress}% recorded progress</p><p>Project lead: {p.owner_name || 'Not assigned yet'}</p><h3>Published milestones</h3>{detail.data!.milestones.length ? <Records rows={detail.data!.milestones} columns={[["title", "Milestone"], ["due_on", "Due"], ["completed_at", "Completed"]]} /> : <p>No milestones have been published yet.</p>}</section>}
  {detail.data?.can_manage && !readOnly && <ProjectRelationship backend={backend} data={data} project={p} onChanged={refresh} />}
  {['all','overview'].includes(section) && <section className="calm-panel"><h2>{detail.data?.internal ? 'Project updates and internal notes' : 'Latest project updates'}</h2>
   {!!detail.data?.updates.length && <Records rows={detail.data.updates} columns={[["body", "Update"], ["audience", "Audience"], ["created_at", "Published"]]} />}
   {!detail.data?.updates.length && <p>No updates have been published for this view.</p>}
   {(offset > 0 || (detail.data?.updates.length || 0) >= 50) && <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Newer updates</button><button disabled={(detail.data?.updates.length || 0) < 50} onClick={() => setOffset(value => value + 50)}>Older updates</button></div>}
   {detail.data?.can_manage && !readOnly && <RpcForm backend={backend} profile={data.profile} name="publish_project_update" initialKey={project} title="Record a project update" submit="Publish update" fields={[
    { name: 'p_body', label: 'Project update', type: 'textarea', required: true }, { name: 'p_audience', label: 'Update audience', required: true, options: [{ value: 'internal', label: 'Internal staff only' }, { value: 'shared', label: 'All authorised project participants' }] },
   ]} build={v => ({ ...v, p_id: updateId, p_project: project })} onSaved={() => { setUpdateId(crypto.randomUUID()); setOffset(0); detail.reload(); }} />}
  </section>}
  {['all','documents'].includes(section) && <ContextDocuments backend={backend} profile={data.profile} project={project} />}
  {['all','work'].includes(section) && <DeliveryWork backend={backend} data={data} project={project} onChanged={onChanged} />}
  {['all','invoices'].includes(section) && (data.profile.principal === 'client' || data.profile.permissions.includes('finance.read')) && <ClientInvoices backend={backend} data={data} project={project} manage={Boolean(detail.data?.can_finance) && !readOnly} />}
 </>}</section>;
}

function ProjectRelationship({ backend, data, project, onChanged }: Props & { project: DeliveryProject['project'] }) {
 const clients = useRpc<{ items: Client[] }>(backend, 'client_portfolio', { p_division: project.division });
 return <details className="workflow-disclosure"><summary>Client relationship and owner</summary><LoadState {...clients} />
  <p>Publishing enables eligible project members to see progress. Clients also require a recorded payment. Document sharing is controlled separately.</p>
  <p>Only an empty project can move to a different client. This clears previous client access, sharing and the payment gate. Projects with delivery or client history need a separate project for the new client.</p>
  {clients.data && <RpcForm key={project.version} backend={backend} profile={data.profile} name="save_project_relationship" initialKey={`${project.code}:${project.version}`} title="Project ownership and client visibility" fields={[
   { name: 'p_client', label: 'Client relationship', options: clients.data.items.map(c => ({ value: c.id, label: c.name })), value: project.client_id || '' },
   { name: 'p_owner', label: 'Responsible project lead', options: people(data), value: project.owner_id || '' },
   { name: 'published', label: 'Project visibility', required: true, options: [{ value: 'internal', label: 'Internal' }, { value: 'published', label: 'Published to eligible project members' }], value: project.published ? 'published' : 'internal' },
  ]} build={v => ({ p_project: project.code, p_client: v.p_client || null, p_owner: v.p_owner || null, p_published: v.published === 'published', p_version: project.version })} onSaved={onChanged} />}
 </details>;
}

export function ClientInvoices({ backend, data, project, manage }: Omit<Props, 'onChanged'> & { project: string; manage: boolean }) {
 const [offset, setOffset] = useState(0), [selected, setSelected] = useState<Row | null>(null), [receipt, setReceipt] = useState(() => crypto.randomUUID());
 const list = useRpc<Row[]>(backend, 'client_invoices', { p_project: project, p_offset: offset });
 const amount = (value: unknown) => Number.isSafeInteger(Number(value)) ? formatLegacyUgx(Number(value)) : 'Unavailable';
 return <section className="calm-panel"><h2>{data.profile.principal === 'client' ? 'Your invoices and recorded payments' : 'Client invoices'}</h2><LoadState {...list} />
  <p>Payments shown here are recorded receipts. Bank reconciliation is a separate process.</p>
  {list.data?.map(row => <article className="context-document" key={String(row.id)}><h3>{String(row.number)} · {String(row.title)}</h3><p>Total {amount(row.total_ugx)} · Recorded payments {amount(row.recorded_paid_ugx)} · Outstanding {amount(row.outstanding_ugx)}</p><p>Due: {String(row.due_on || 'Not set')} · {String(row.status)} · {row.client_visible ? 'Published to client' : 'Internal'}</p>
   {!!row.document_id && <a href={`/documents?document=${encodeURIComponent(String(row.document_id))}`} onClick={e => { e.preventDefault(); openWorkspace(`/documents?document=${encodeURIComponent(String(row.document_id))}`); }}>Open invoice document</a>}
   {manage && <div className="actions"><Action backend={backend} name="publish_client_invoice" args={{ p_id: row.id, p_version: row.version, p_visible: !row.client_visible }} onDone={list.reload}>{row.client_visible ? 'Hide from client' : 'Publish verified invoice'}</Action>{row.status === 'released' && <button type="button" onClick={() => setSelected(row)}>Record payment</button>}</div>}
  </article>)}
  {!list.loading && !list.error && !list.data?.length && <p>No published invoices are available in this view.</p>}
  <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Previous invoices</button><button disabled={(list.data?.length || 0) < 50} onClick={() => setOffset(value => value + 50)}>Next invoices</button></div>
  {manage && selected && <RpcForm key={String(selected.id)} backend={backend} profile={data.profile} name="record_client_receipt" initialKey={String(selected.id)} title={`Record receipt · ${selected.number}`} fields={[
   { name: 'p_amount', label: 'Received amount (UGX)', type: 'number', min: 1, required: true }, { name: 'p_reference', label: 'Payment reference', required: true }, { name: 'p_received', label: 'Received date', type: 'date', required: true },
  ]} build={v => ({ ...v, p_id: receipt, p_invoice: selected.id, p_amount: Number(v.p_amount) })} onSaved={() => { setReceipt(crypto.randomUUID()); setSelected(null); list.reload(); }} />}
 </section>;
}
