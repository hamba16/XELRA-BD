export const DOCUMENT_BRAND = 'Dreniak Limited';
export const DOCUMENT_CONTENT_LIMIT = 256_000;
export type DocumentBlock = { kind: 'heading'; text: string; level: number } | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[]; ordered: boolean } | { kind: 'table'; rows: string[][] };
export interface BrandedDocument { title: string; status?: string; blocks: DocumentBlock[] }
export function validateDocumentContent(text: string): void {
  if (new TextEncoder().encode(text).length > DOCUMENT_CONTENT_LIMIT) throw Error('The document is limited to 256 KB. Split it into separate documents before downloading.');
}
/** Retains existing saved outlines as text; never interprets HTML or executes embedded content. */
export function documentContent(title: string, source: string): BrandedDocument {
  validateDocumentContent(source);
  const blocks: DocumentBlock[] = [];
  for (const raw of source.replace(/\r\n?/g, '\n').split('\n')) {
    const text = raw.trim();
    if (!text) continue;
    const heading = /^(#{1,6})\s+(.+)$/.exec(text);
    if (heading) {
      if (!blocks.length && heading[1] === '#' && heading[2] === title) continue;
      blocks.push({ kind: 'heading', text: heading[2], level: Math.min(3, Math.max(1, heading[1].length - 1)) }); continue;
    }
    if (text.startsWith('|') && text.endsWith('|')) {
      const cells = text.slice(1, -1).split('|').map(cell => cell.trim());
      if (cells.every(cell => /^:?-+:?$/.test(cell))) continue;
      const last = blocks.at(-1);
      if (last?.kind === 'table') last.rows.push(cells); else blocks.push({ kind: 'table', rows: [cells] });
      continue;
    }
    const item = /^(?:([-*])|\d+[.)])\s+(.+)$/.exec(text);
    if (item) {
      const ordered = !item[1], last = blocks.at(-1);
      if (last?.kind === 'list' && last.ordered === ordered) last.items.push(item[2]);
      else blocks.push({ kind: 'list', ordered, items: [item[2]] });
    } else blocks.push({ kind: 'paragraph', text });
  }
  return { title, blocks };
}
