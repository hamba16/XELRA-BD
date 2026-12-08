import { CHECKLIST_REFERENCES, type ChecklistKind } from './reference/checklists';
import { REFERENCE_NOTICE } from './reference/types';
export default function ChecklistReferencePicker({ kind, selectedId, onSelect }: { kind?: ChecklistKind; selectedId: string; onSelect: (id: string) => void }) {
  const references = CHECKLIST_REFERENCES.filter(item => !kind || item.kind === kind);
  const selected = references.find(item => item.id === selectedId);
  return <section className="calm-panel" aria-label="Checklist reference starters">
    <h3>Start from a working procedure</h3>
    <p>Choose a blank Dreniak checklist with suggested roles, evidence and due logic. Review the tasks and save through the existing checklist workflow.</p>
    <label>Reference checklist starter<select value={selected?.id || ''} onChange={event => onSelect(event.target.value)}><option value="">Blank checklist</option>{references.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
    {selected && <><p>{selected.purpose}</p><p className="muted">{REFERENCE_NOTICE} Your selected division controls the saved scope. Each starter keeps its own draft.</p><details><summary>Review {selected.steps.length} suggested steps</summary><ol>{selected.steps.map(item => <li key={item.title}><strong>{item.title}</strong><p>{item.ownerRole} · {item.evidence} Due: {item.due}</p></li>)}</ol></details></>}
  </section>;
}
