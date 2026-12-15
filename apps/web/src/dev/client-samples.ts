// Isolated synthetic client records; this adapter is only imported by DEV samples.
import type { Profile, Snapshot } from '../data';
import type { Row } from '../workflow-ui';
export function createClientSamples(profile: Profile, snapshot: Snapshot, workflow: { rpc: (name: string, args: Row) => Promise<unknown> }) {
 const clients: Row[] = [], updates: Row[] = [];
 const relationships = new Map<string, Row>();
 const names = new Set(['client_portfolio','save_client_account','save_project_relationship','publish_project_update','delivery_project','client_invoices']);
 const canManage = (division: string) => profile.permissions.includes('projects.manage') && (profile.permissions.includes('view.combined') || profile.divisions.includes(division as 'ENG' | 'AMG'));
 return { has: (name: string) => names.has(name), async rpc(name: string, a: Row) {
  if (['save_client_account','save_project_relationship','publish_project_update'].includes(name) && profile.impersonation?.active) throw Error('Read-only while viewing as another user.');
  if (name === 'client_portfolio') {
   if (!profile.permissions.includes('projects.manage')) throw Error('Client oversight is restricted to authorised directors.');
   const items = clients.filter(c => (!a.p_client || c.id === a.p_client) && canManage(String(c.division)) && (!a.p_division || c.division === a.p_division) && String(c.name).toLowerCase().includes(String(a.p_search || '').toLowerCase())).map(c => ({ ...c,
    owner_name: snapshot.people.find(p => p.id === c.owner_id)?.full_name || null,
    projects: snapshot.projects.filter(p => relationships.get(p.code)?.client_id === c.id && (!a.p_country || !p.country_code || p.country_code === a.p_country)).map(p => ({ ...p, status: 'active', overdue_milestones: 0, last_update: updates.find(u => u.project === p.code)?.created_at || null })),
   })).filter(c => !a.p_country || c.projects.length);
   const offset = Number(a.p_offset || 0); return structuredClone({ items: items.slice(offset, offset + 50), has_more: items.length > offset + 50 });
  }
  if (name === 'save_client_account') {
   if (!canManage(String(a.p_division))) throw Error('Client management is restricted to this division.');
   const previous = clients.find(c => c.id === a.p_id);
   if (previous && previous.version !== a.p_version) throw Error('This client changed. Refresh before saving.');
   const record = { id: a.p_id, division: a.p_division, name: a.p_name, owner_id: a.p_owner, notes: a.p_notes, version: Number(a.p_version) + 1, updated_at: new Date().toISOString() };
   if (previous) Object.assign(previous, record); else clients.push(record); return a.p_id;
  }
  const project = snapshot.projects.find(p => p.code === a.p_project);
  if (!project) throw Error('This project is not available to you.');
  const relation = relationships.get(project.code) || { published: true, version: project.version || 1 };
  if (name === 'save_project_relationship') {
   if (!canManage(project.division) || relation.version !== a.p_version) throw Error('The project changed or is restricted.');
   if (a.p_client && !clients.some(c => c.id === a.p_client && c.division === project.division)) throw Error('Choose a client in this project division.');
   relationships.set(project.code, { client_id: a.p_client, owner_id: a.p_owner, published: a.p_published, version: Number(a.p_version) + 1 }); return Number(a.p_version) + 1;
  }
  if (name === 'publish_project_update') {
   if (!canManage(project.division)) throw Error('You cannot publish updates for this project.');
   if (!String(a.p_body || '').trim() || String(a.p_body).length > 4000) throw Error('Provide an update of 1 to 4000 characters.');
   if (!updates.some(u => u.id === a.p_id)) updates.unshift({ id: a.p_id, project: project.code, body: a.p_body, audience: a.p_audience, created_at: new Date().toISOString() }); return a.p_id;
  }
  if (name === 'client_invoices') return workflow.rpc('client_invoices', a);
  const original = await workflow.rpc('project_detail', { p_code: project.code }) as { milestones: Row[] };
  return structuredClone({ project: { code: project.code, title: project.title, division: project.division, progress: project.progress, status: 'active', ...relation,
   owner_name: snapshot.people.find(p => p.id === relation.owner_id)?.full_name || null, client_name: clients.find(c => c.id === relation.client_id)?.name || null },
   can_manage: canManage(project.division), can_finance: profile.permissions.includes('finance.manage'), internal: profile.principal === 'staff',
   updates: updates.filter(u => u.project === project.code && (profile.principal === 'staff' || u.audience === 'shared')).slice(Number(a.p_offset || 0), Number(a.p_offset || 0) + 50),
   milestones: (original.milestones || []).filter(m => profile.principal === 'staff' || m.published),
  });
 } };
}
