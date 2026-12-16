import { useMemo } from 'react';
import { DOCUMENT_BRAND, documentContent } from './document-content';

export function DocumentPreview({ title, content }: { title: string; content: string }) {
  const document = useMemo(() => { try { return documentContent(title, content); } catch { return null; } }, [title, content]);
  if (!document) return <p role="alert">This document is too large to preview. Split it into smaller documents.</p>;
  return <section className="document-preview" aria-label="Branded document preview">
    <header><img src="/brand/dreniak-document.png" alt={DOCUMENT_BRAND} width="264" height="64" /><p>{document.status || 'Draft for review'}</p></header>
    <h3 className="document-preview-title">{title}</h3>
    {document.blocks.map((block, i) => {
      if (block.kind === 'heading') { const Heading = `h${block.level + 3}` as 'h4' | 'h5' | 'h6'; return <Heading key={i}>{block.text}</Heading>; }
      if (block.kind === 'paragraph') return <p key={i}>{block.text}</p>;
      if (block.kind === 'fields') return <dl className="document-preview-fields" key={i}>{block.rows.map(([label, value], n) => <div key={n}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
      if (block.kind === 'checklist') return <ul className="document-preview-checklist" key={i}>{block.items.map((item, n) => <li key={n}><span aria-label={item.checked ? 'Checked' : 'Not checked'}>{item.checked ? '☑' : '☐'}</span> {item.text}</li>)}</ul>;
      if (block.kind === 'list') { const List = block.ordered ? 'ol' : 'ul'; return <List key={i}>{block.items.map((item, n) => <li key={n}>{item}</li>)}</List>; }
      return <div className="document-preview-table" key={i} role="region" tabIndex={0} aria-label={`${title}: ${block.rows[0]?.[0] || 'Document'} table`}><table><thead><tr>{block.rows[0]?.map((cell, n) => <th scope="col" key={n}>{cell}</th>)}</tr></thead><tbody>{block.rows.slice(1).map((row, n) => <tr key={n}>{row.map((cell, c) => <td key={c}>{cell}</td>)}</tr>)}</tbody></table></div>;
    })}
    <footer>{DOCUMENT_BRAND} — {document.status || 'Draft for review'}</footer>
  </section>;
}
