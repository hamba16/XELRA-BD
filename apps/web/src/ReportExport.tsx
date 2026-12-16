import { useState } from 'react';
import { parseCsv } from '../../../packages/lab/src/lib/finance';
import { downloadDocx } from './document-docx';

export function ReportExport({ name, content, label, disabled }: { name: string; content: () => string; label: string; disabled?: boolean }) {
  const [format, setFormat] = useState('docx'), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const download = async () => {
    setBusy(true); setError('');
    try {
      const source = content();
      if (format === 'docx') await downloadDocx(name.replace(/\.csv$/, ''), label.replace(/^Export /, ''), {
        title: label.replace(/^Export /, ''), status: 'Export of visible records', blocks: [
          { kind: 'paragraph', text: 'This report contains the records visible to the current profile at export. It does not approve records or confirm payments.' },
          { kind: 'table', rows: parseCsv(source, 10_000) },
        ],
      });
      else {
        const url = URL.createObjectURL(new Blob([source], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a'); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) { setError((error as Error).message); } finally { setBusy(false); }
  };
  return <div className="actions"><label>{label} format<select value={format} onChange={event => setFormat(event.target.value)} disabled={busy}><option value="docx">Branded Word (.docx)</option><option value="csv">CSV data (.csv)</option></select></label><button type="button" disabled={disabled || busy} onClick={() => void download()}>{label}</button>{error && <p role="alert">{error}</p>}</div>;
}
