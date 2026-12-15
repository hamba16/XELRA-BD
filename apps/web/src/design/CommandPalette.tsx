import { useEffect, useRef, type RefObject } from 'react';
import type { Command } from '../../../../packages/lab/src/ui/commands';

export type PaletteCommand = Omit<Command, 'group'> & { group: string; searchMatch?: boolean };
function matches(label: string, query: string) {
  const indices: number[] = [];
  let cursor = 0;
  for (const letter of query.toLocaleLowerCase().trim()) {
    const at = label.toLocaleLowerCase().indexOf(letter, cursor);
    if (at < 0) return null;
    indices.push(at); cursor = at + 1;
  }
  return indices;
}
export function CommandPalette({ dialog, commands, query, onQuery, onClose, onRun, status }: {
  dialog: RefObject<HTMLDialogElement | null>; commands: PaletteCommand[]; query: string;
  onQuery: (value: string) => void; onClose: () => void; onRun: (command: PaletteCommand) => void;
  status?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const results = commands.map(command => ({ command, hits: command.searchMatch ? [] : matches(command.label, query) })).filter(result => result.hits !== null);
  const groups = [...new Set(results.map(result => result.command.group))];
  useEffect(() => { if (dialog.current?.open) input.current?.focus(); }, [query, dialog]);
  return <dialog ref={dialog} className="cmdk glass-overlay" aria-label="XELRA command centre" onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }} onKeyDown={event => {
    const buttons = [...(dialog.current?.querySelectorAll<HTMLButtonElement>('[data-command]') || [])];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    } else if (event.key === 'Enter' && event.target === input.current && results[0]) { event.preventDefault(); onRun(results[0].command); }
    else if (event.key === 'Home' && index >= 0) { event.preventDefault(); buttons[0]?.focus(); }
    else if (event.key === 'End' && index >= 0) { event.preventDefault(); buttons.at(-1)?.focus(); }
  }}>
    <div className="palette">
      <p className="command-brand">XELRA / Command centre</p>
      <div className="actions"><input ref={input} autoFocus aria-label="Find a page or action" value={query} onChange={event => onQuery(event.target.value)} placeholder="Find a page or action…" /><button type="button" onClick={onClose}>Close</button></div>
      <div className="command-results">
        {status && <p role="status">{status}</p>}
        {groups.map(group => <section className="command-group" key={group} aria-label={group}><h2>{group}</h2>{results.filter(result => result.command.group === group).map(({ command, hits }) => <button key={command.id} type="button" data-command onClick={() => onRun(command)}>
          <span>{[...command.label].map((letter, index) => hits?.includes(index) ? <mark key={index}>{letter}</mark> : letter)}</span>{' '}<small>{command.group}</small>{' '}<kbd aria-hidden="true">Enter</kbd>
        </button>)}</section>)}
        {!results.length && <p role="status">No matching actions. Try a shorter search.</p>}
      </div>
      <p className="command-help">↑ ↓ Move · Enter Open · Esc Close</p>
    </div>
  </dialog>;
}
