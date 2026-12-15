// Development-only work and activity records, isolated per synthetic profile.
import type { Profile, Snapshot } from '../data';
import type { Row } from '../workflow-ui';
export function createDeliverySamples(profile: Profile, snapshot: Snapshot) {
 const items: Row[] = [], events: Row[] = [], activity: Row[] = [];
 const names = new Set(['delivery_items','delivery_item_detail','create_delivery_item','update_delivery_item','activity_page','read_activity','workspace_search']);
 const manager = profile.permissions.includes('projects.manage') || profile.permissions.includes('registers.manage');
 const announce = (item: Row) => activity.unshift({ id: crypto.randomUUID(), event: 'Work updated', read_at: null, created_at: new Date().toISOString(), link: item.project ? `/projects?project=${item.project}&work=${item.id}` : `/maintenance?work=${item.id}` });
 return { has: (name: string) => names.has(name), async rpc(name: string, a: Row): Promise<unknown> {
  if (name === 'workspace_search') {
   const q = String(a.p_query || '').toLowerCase(); if (q.length < 2) return [];
   return [...snapshot.projects.filter(p => (!a.p_country || !p.country_code || p.country_code === a.p_country) && `${p.code} ${p.title}`.toLowerCase().includes(q)).map(p => ({ id: `project:${p.code}`, kind: 'Projects', label: `${p.code} · ${p.title}`, link: `/projects?project=${p.code}` })),
    ...snapshot.documents.filter(d => `${d.doc_no} ${d.title}`.toLowerCase().includes(q)).map(d => ({ id: `document:${d.id}`, kind: 'Documents', label: `${d.doc_no} · ${d.title}`, link: `/documents?document=${d.id}` })),
    ...items.filter(i => `${i.title} ${i.description}`.toLowerCase().includes(q)).map(i => ({ id: `work:${i.id}`, kind: 'Work', label: i.title, link: i.project ? `/projects?project=${i.project}&work=${i.id}` : `/maintenance?work=${i.id}` })),
    ...snapshot.requests.filter(r => r.payload.title.toLowerCase().includes(q)).map(r => ({ id: `request:${r.id}`, kind: 'Requests', label: r.payload.title, link: `/requests?request=${r.id}` })),
   ].slice(0, 80);
  }
  if (name === 'activity_page') return structuredClone(activity.slice(Number(a.p_offset || 0), Number(a.p_offset || 0) + 50));
  if (name === 'read_activity') { const row = activity.find(r => r.id === a.p_id); if (row) row.read_at = new Date().toISOString(); return Boolean(row); }
  if (name === 'delivery_items') {
   const rows = items.filter(i => (!a.p_project || i.project === a.p_project) && (!a.p_asset || i.asset_id === a.p_asset) && (!a.p_kind || i.kind === a.p_kind) && (!a.p_open || !['completed','cancelled'].includes(String(i.status))));
   const offset = Number(a.p_offset || 0); return structuredClone({ items: rows.slice(offset,offset + 50), has_more: rows.length > offset + 50 });
  }
  if (name === 'delivery_item_detail') { const item = items.find(i => i.id === a.p_id); if (!item) throw Error('This work item is not available.'); return structuredClone({ item, events: events.filter(e => e.item_id === item.id) }); }
  if (profile.impersonation?.active) throw Error('Read-only while viewing as another user.');
  if (name === 'create_delivery_item') {
   if (!manager && !(profile.principal === 'client' && a.p_kind === 'request')) throw Error('You cannot assign work in this division.');
   if (!a.p_project && !a.p_asset) throw Error('Choose a project or maintenance asset.');
   if (a.p_project && !snapshot.projects.some(p => p.code === a.p_project)) throw Error('Choose an authorised project.');
   const old = items.find(i => i.id === a.p_id); if (old) return old.id;
   const item = { id: a.p_id, kind: a.p_kind, project: a.p_project, asset_id: a.p_asset, title: a.p_title, description: a.p_description, owner_id: a.p_owner, due_on: a.p_due, repeat_days: a.p_repeat, external_shared: profile.principal === 'client' || a.p_shared, status: 'open', version: 1, created_by: profile.id, document_id: null, evidence: '' };
   items.unshift(item); events.unshift({ item_id: item.id, status: 'open', note: 'Created', created_at: new Date().toISOString() }); announce(item); return item.id;
  }
  const item = items.find(i => i.id === a.p_id); if (!item || item.version !== a.p_version || ['completed','cancelled'].includes(String(item.status))) throw Error('This work item changed or is closed. Refresh before saving.');
  if (!manager && item.owner_id !== profile.id && !(item.kind === 'request' && item.created_by === profile.id && a.p_status === item.status)) throw Error('Only the owner or project manager can update this work.');
  if (!String(a.p_note || '').trim()) throw Error('Provide an update or evidence.');
  if (a.p_status !== item.status && !((item.status === 'open' && a.p_status === 'in_progress') || (item.status === 'in_progress' && a.p_status === 'in_review') || (manager && item.status === 'in_review' && ['completed','in_progress'].includes(String(a.p_status))) || (manager && a.p_status === 'cancelled'))) throw Error('Start work, submit evidence for review, then have the manager complete it.');
  Object.assign(item, { status: a.p_status, owner_id: a.p_owner, due_on: a.p_due, document_id: a.p_document, evidence: a.p_note, version: Number(item.version) + 1 });
  events.unshift({ item_id: item.id, status: item.status, note: a.p_note, created_at: new Date().toISOString() }); announce(item);
  if (a.p_status === 'completed' && item.repeat_days) { const date = new Date(Math.max(Date.now(), new Date(String(item.due_on)).getTime())); date.setDate(date.getDate() + Number(item.repeat_days)); items.unshift({ ...item, id: crypto.randomUUID(), previous_item: item.id, status: 'open', version: 1, evidence: '', document_id: null, due_on: date.toISOString().slice(0,10) }); }
  return item.version;
 } };
}
