import { useState } from 'react';
import type { Backend, Snapshot } from './data';
import { Action, LoadState, useRpc, type Row } from './workflow-ui';
import { openWorkspace } from './workspace-links';

export function WorkspaceLink({ href, children }: { href: string; children: import('react').ReactNode }) {
 return <a href={href} onClick={e => { e.preventDefault(); openWorkspace(href); }}>{children}</a>;
}
export default function ActionCentre({ backend, data, queueCount }: { backend: Backend; data: Snapshot; queueCount: number }) {
 const work = useRpc<{ items: Row[]; has_more: boolean }>(backend, 'delivery_items', { p_open: true, p_country: data.region || null, p_attention: true });
 const [uploads] = useState(() => {
  try { const prefix = `xelra-document-upload:${data.profile.id}:`; return Object.keys(localStorage).filter(key => key.startsWith(prefix)).map(key => key.slice(prefix.length)); } catch { return []; }
 });
 const items = work.data?.items || [];
 return <section className="calm-panel"><h2>Action centre</h2><p>Work waiting for you, overdue follow-up and files still saved on this device.</p><LoadState {...work} />
  <ul className="calm-list">{data.requests.filter(r => r.can_decide && r.status === 'pending').map(r => <li key={r.id}><WorkspaceLink href={`/requests?request=${encodeURIComponent(r.id)}`}>Review {r.payload.title}</WorkspaceLink></li>)}
   {items.map(item => <li key={String(item.id)}><WorkspaceLink href={item.project ? `/projects?project=${item.project}&work=${item.id}` : `/maintenance?work=${item.id}`}>{String(item.title)}</WorkspaceLink><span>{String(item.status).replaceAll('_',' ')}{item.due_on ? ` · due ${item.due_on}` : ' · no due date'}</span></li>)}
   {uploads.map(id => <li key={id}><WorkspaceLink href={`/documents?document=${encodeURIComponent(id)}`}>Resume saved document upload</WorkspaceLink></li>)}
   {queueCount > 0 && <li><WorkspaceLink href="/capture">Sync {queueCount} saved field report{queueCount === 1 ? '' : 's'}</WorkspaceLink></li>}
  </ul>
  {!work.loading && !work.error && !items.length && !uploads.length && !queueCount && !data.requests.some(r => r.can_decide && r.status === 'pending') && <p>No action is waiting in this view.</p>}
  {work.data?.has_more && <p>More open work is available in <WorkspaceLink href="/work-orders">Work Orders</WorkspaceLink>.</p>}
 </section>;
}
export function ActivityFeed({ backend }: { backend: Backend }) {
 const [offset, setOffset] = useState(0);
 const list = useRpc<Row[]>(backend, 'activity_page', { p_offset: offset });
 return <section className="workflow-stack"><h3>Project and delivery notifications</h3><LoadState {...list} />
  {list.data?.map(row => <article className="context-document" key={String(row.id)}><WorkspaceLink href={String(row.link)}>{String(row.event)}</WorkspaceLink><p>{new Date(String(row.created_at)).toLocaleString('en-GB')} · {row.read_at ? 'Read' : 'Unread'}</p>{!row.read_at && <Action backend={backend} name="read_activity" args={{ p_id: row.id }} onDone={list.reload}>Mark read</Action>}</article>)}
  {!list.loading && !list.error && !list.data?.length && <p>No project notifications in this view.</p>}
  <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Newer notifications</button><button disabled={(list.data?.length || 0) < 50} onClick={() => setOffset(value => value + 50)}>Older notifications</button></div>
 </section>;
}
