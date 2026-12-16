export const DOCUMENT_BRAND = 'Dreniak Limited';
export const DOCUMENT_CONTENT_LIMIT = 256_000;
export type DocumentBlock = { kind: 'heading'; text: string; level: number } | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[]; ordered: boolean } | { kind: 'table'; rows: string[][] }
  | { kind: 'fields'; rows: [string, string][] } | { kind: 'checklist'; items: { text: string; checked: boolean }[] };
export interface BrandedDocument { title: string; status?: string; blocks: DocumentBlock[] }
export function validateDocumentContent(text: string): void {
  if (new TextEncoder().encode(text).length > DOCUMENT_CONTENT_LIMIT) throw Error('The document is limited to 256 KB. Split it into separate documents before downloading.');
}
/** Retains existing saved outlines as text; never interprets HTML or executes embedded content. */
export function documentContent(title: string, source: string): BrandedDocument {
  validateDocumentContent(source);
  const blocks: DocumentBlock[] = [];
  let status: string | undefined;
  let boundary = true;
  for (const raw of source.replace(/\r\n?/g, '\n').split('\n')) {
    const text = raw.trim();
    if (!text) { boundary = true; continue; }
    if (!blocks.length && !status && text.startsWith('Status: ')) { status = text.slice(8); continue; }
    const heading = /^(#{1,6})\s+(.+)$/.exec(text);
    if (heading) {
      if (!blocks.length && heading[1] === '#' && heading[2] === title) continue;
      blocks.push({ kind: 'heading', text: heading[2], level: Math.min(3, Math.max(1, heading[1].length - 1)) }); boundary = true; continue;
    }
    if (text.startsWith('|') && text.endsWith('|')) {
      const cells = text.slice(1, -1).split(/(?<!\\)\|/).map(cell => cell.trim().replace(/\\\|/g, '|'));
      if (cells.every(cell => /^:?-+:?$/.test(cell))) continue;
      const last = blocks.at(-1);
      if (!boundary && last?.kind === 'table') last.rows.push(cells); else blocks.push({ kind: 'table', rows: [cells] });
      boundary = false;
      continue;
    }
    const check = /^[-*]\s+\[([ xX])\]\s+(.+)$/.exec(text);
    if (check) {
      const item = { text: check[2], checked: check[1].toLowerCase() === 'x' }, last = blocks.at(-1);
      if (!boundary && last?.kind === 'checklist') last.items.push(item); else blocks.push({ kind: 'checklist', items: [item] });
      boundary = false; continue;
    }
    const field = /^([^:]{1,64}):\s+(.+)$/.exec(text);
    if (field && !/^https?$/i.test(field[1]) && !/^(?:[-*]|\d+[.)])\s/.test(text)) {
      const last = blocks.at(-1), row: [string, string] = [field[1], field[2]];
      if (!boundary && last?.kind === 'fields') last.rows.push(row); else blocks.push({ kind: 'fields', rows: [row] });
      boundary = false; continue;
    }
    const item = /^(?:([-*])|\d+[.)])\s+(.+)$/.exec(text);
    if (item) {
      const ordered = !item[1], last = blocks.at(-1);
      if (!boundary && last?.kind === 'list' && last.ordered === ordered) last.items.push(item[2]);
      else blocks.push({ kind: 'list', ordered, items: [item[2]] });
    } else blocks.push({ kind: 'paragraph', text });
    boundary = false;
  }
  return { title, status, blocks };
}
