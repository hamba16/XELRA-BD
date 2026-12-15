import { useState } from 'react';
import type { Backend, DocumentRow, Snapshot } from './data';
import { LoadState, Records, RpcForm, useRpc, type Field, type Row } from './workflow-ui';
import { DocumentAccess } from './ContextDocuments';

type Props = { backend: Backend; data: Snapshot; project?: string; asset?: string; kind?: 'request' | 'delivery' | 'maintenance'; onChanged: () => void };
type Item = { id: string; kind: string; project: string | null; asset_id: string | null; title: string; description: string; owner_id: string | null; due_on: string | null; status: string; evidence: string; document_id: string | null; external_shared: boolean; version: number; created_by: string; repeat_days: number | null };
export default function DeliveryWork(props: Props) {
 const { backend, data, project, asset, kind, onChanged } = props;
 const [offset, setOffset] = useState(0), [openOnly, setOpenOnly] = useState(false), [selected, setSelected] = useState(() => new URLSearchParams(location.search).get('work') || ''), [creating, setCreating] = useState(false);
 const list = useRpc<{ items: Item[]; has_more: boolean }>(backend, 'delivery_items', { p_project: project || null, p_asset: asset || null, p_kind: kind || null, p_open: openOnly, p_offset: offset, p_country: data.region || null });
 const manage = data.profile.permissions.includes('projects.manage') || (kind === 'maintenance' && data.profile.permissions.includes('registers.manage'));
 const canCreate = !data.profile.impersonation?.active && (manage || (data.profile.principal === 'client' && !!project));
 const refresh = () => { list.reload(); onChanged(); };
 return <section className="calm-panel"><header className="actions"><h2>{kind === 'maintenance' ? 'Maintenance schedule and history' : 'Requests and delivery work'}</h2>{canCreate && <button type="button" aria-expanded={creating} onClick={() => setCreating(value => !value)}>{data.profile.principal === 'client' ? 'New project request' : 'Assign work'}</button>}</header>
  <button type="button" aria-pressed={openOnly} onClick={() => { setOpenOnly(value => !value); setOffset(0); }}>{openOnly ? 'Showing open work' : 'Show open work only'}</button><LoadState {...list} />
  {list.data?.items.map(item => <article className="context-document" key={item.id}><button type="button" className="link-button" onClick={() => setSelected(item.id)}>{item.title}</button><p>{item.kind} · {item.status.replaceAll('_', ' ')} · Due {item.due_on || 'not set'} · {item.owner_id ? data.people.find(p => p.id === item.owner_id)?.full_name || 'Assigned project member' : 'Owner not assigned'}</p>{item.repeat_days && <p>Next cycle: {item.repeat_days} days after reviewed completion.</p>}</article>)}
  {!list.loading && !list.error && !list.data?.items.length && <p>No work items match this view.</p>}
  <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Previous work</button><button disabled={!list.data?.has_more} onClick={() => setOffset(value => value + 50)}>Next work</button></div>
  {creating && canCreate && <CreateWork {...props} onChanged={() => { setCreating(false); refresh(); }} />}
  {selected && <WorkDetail key={selected} {...props} id={selected} onChanged={refresh} onClose={() => setSelected('')} />}
 </section>;
}
function CreateWork({ backend, data, project, asset, kind, onChanged }: Props) {
 const [id] = useState(() => crypto.randomUUID());
 const client = data.profile.principal === 'client';
 const fields: Field[] = [
  ...(!project ? [{ name: 'p_project', label: 'Work project', value: kind === 'maintenance' ? '' : undefined, options: data.projects.map(p => ({ value: p.code, label: `${p.code} · ${p.title}` })), required: kind !== 'maintenance' }] : []),
  ...(!kind && !client ? [{ name: 'p_kind', label: 'Work type', required: true, options: [{ value: 'delivery', label: 'Delivery task' }, { value: 'request', label: 'Client request' }] }] : []),
  { name: 'p_title', label: 'Work title', required: true }, { name: 'p_description', label: 'What is needed?', type: 'textarea', required: true },
  ...(!client ? [{ name: 'p_owner', label: 'Work owner', options: data.people.filter(p => ['staff','contractor'].includes(p.principal) && p.status === 'active').map(p => ({ value: p.id, label: p.full_name })) }, { name: 'p_due', label: 'Work due date', type: 'date' as const },
   ...(kind === 'maintenance' ? [{ name: 'p_repeat', label: 'Repeat after completion (days, optional)', type: 'number' as const, min: 1, max: 3650 }] : [{ name: 'audience', label: 'Work audience', required: true, options: [{ value: 'internal', label: 'Internal project team' }, { value: 'shared', label: 'Authorised project participants' }] }]),
  ] : []),
 ];
 return <RpcForm backend={backend} profile={data.profile} name="create_delivery_item" initialKey={`${project || 'all'}:${asset || 'none'}:${kind || 'work'}`} title={client ? 'Request help with this project' : 'Assign project or maintenance work'} submit={client ? 'Send project request' : 'Create work item'} fields={fields}
  build={v => ({ p_id: id, p_kind: client ? 'request' : kind || v.p_kind, p_project: project || v.p_project || null, p_asset: asset || null, p_title: v.p_title, p_description: v.p_description, p_owner: client ? null : v.p_owner || null, p_due: v.p_due || null, p_repeat: v.p_repeat ? Number(v.p_repeat) : null, p_shared: client || v.audience === 'shared' })} onSaved={onChanged}>
  {kind === 'maintenance' && <p>Recurring work creates one follow-up after the manager reviews completion. Choose a due date when setting an interval. To attach maintenance to a particular asset, open that asset’s register record.</p>}
 </RpcForm>;
}
function WorkDetail({ backend, data, id, onChanged, onClose }: Props & { id: string; onClose: () => void }) {
 const detail = useRpc<{ item: Item; events: Row[] }>(backend, 'delivery_item_detail', { p_id: id });
 const item = detail.data?.item;
 return <section className="form-panel"><button type="button" onClick={onClose}>Close work details</button><LoadState {...detail} />{item && <>
  <h3>{item.title}</h3><p>{item.description}</p><p>{item.external_shared ? 'Shared project work' : 'Internal work'} · {item.status.replaceAll('_', ' ')}</p>
  {item.evidence && <p>{item.evidence}</p>}
  {item.document_id && <WorkEvidence backend={backend} data={data} id={item.document_id} />}
  <Records rows={detail.data!.events} columns={[["status", "Status"], ["note", "Update"], ["created_at", "Recorded"]]} />
  {!data.profile.impersonation?.active && !['completed','cancelled'].includes(item.status) && <UpdateWork key={item.version} backend={backend} data={data} item={item} onChanged={() => { detail.reload(); onChanged(); }} />}
 </>}</section>;
}
function WorkEvidence({ backend, data, id }: { backend: Backend; data: Snapshot; id: string }) {
 const record = useRpc<{ document: DocumentRow }>(backend, 'document_detail', { p_id: id });
 return <><LoadState {...record} />{record.data && <DocumentAccess backend={backend} profile={data.profile} document={record.data.document} />}</>;
}
function UpdateWork({ backend, data, item, onChanged }: { backend: Backend; data: Snapshot; item: Item; onChanged: () => void }) {
 const manager = data.profile.permissions.includes('projects.manage') || (item.kind === 'maintenance' && data.profile.permissions.includes('registers.manage'));
 const owner = item.owner_id === data.profile.id;
 const requestor = item.kind === 'request' && item.created_by === data.profile.id;
 const documents = useRpc<{ items: DocumentRow[] }>(backend, 'document_library', { p_project: item.project || 'CORP' });
 if (!manager && !owner && !requestor) return null;
 const states = [item.status, ...(manager || owner ? item.status === 'open' ? ['in_progress'] : item.status === 'in_progress' ? ['in_review'] : [] : []), ...(manager ? [...(item.status === 'in_review' ? ['in_progress','completed'] : []), 'cancelled'] : [])];
 const owners = data.people.filter(p => ['staff','contractor'].includes(p.principal) && p.status === 'active').map(p => ({ value: p.id, label: p.full_name }));
 if (item.owner_id && !owners.some(p => p.value === item.owner_id)) owners.push({ value: item.owner_id, label: 'Current assigned owner' });
 return <RpcForm backend={backend} profile={data.profile} name="update_delivery_item" initialKey={`${item.id}:${item.version}`} title="Update work and evidence" fields={[
  { name: 'p_status', label: 'Work status', required: true, value: item.status, options: states.map(value => ({ value, label: value.replaceAll('_',' ') })) },
  { name: 'p_note', label: 'Progress, evidence or response', type: 'textarea', required: true },
  ...((manager || owner) ? [{ name: 'p_document', label: 'Supporting document', value: item.document_id || '', options: (documents.data?.items || []).filter(d => d.has_file).map(d => ({ value: d.id, label: `${d.doc_no} · ${d.title}` })) }] : []),
  ...(manager ? [{ name: 'p_owner', label: 'Work owner', value: item.owner_id || '', options: owners }, { name: 'p_due', label: 'Work due date', type: 'date' as const, value: item.due_on || '' }] : []),
 ]} build={v => ({ p_id: item.id, p_version: item.version, p_status: v.p_status, p_note: v.p_note, p_document: (manager || owner) ? v.p_document || null : item.document_id, p_owner: manager ? v.p_owner || null : item.owner_id, p_due: manager ? v.p_due || null : item.due_on })} onSaved={onChanged} />;
}
