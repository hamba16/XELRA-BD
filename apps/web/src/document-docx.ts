import { DOCUMENT_BRAND, documentContent, type BrandedDocument } from './document-content';

export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const utf8 = new TextEncoder();
const xml = (value: string) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const envelope = (name: string, body: string) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${name} xmlns:w="${ns}" xmlns:r="${rel}">${body}</w:${name}>`;
const run = (value: string, properties = '') => `<w:r>${properties ? `<w:rPr>${properties}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(value)}</w:t></w:r>`;
const paragraph = (value: string, properties = '') => `<w:p><w:pPr>${properties}</w:pPr>${run(value)}</w:p>`;
const cellParagraph = (value: string, header = false, align = 'left') => `<w:p><w:pPr><w:pStyle w:val="TableText"/><w:jc w:val="${align}"/>${header ? '<w:keepNext/>' : ''}</w:pPr>${run(value, header ? '<w:b/><w:color w:val="FFFFFF"/>' : '')}</w:p>`;

/** Keep prose columns readable while reserving only the space short values need. */
export function documentTableWidths(rows: readonly string[][], total: number): number[] {
  const count = Math.max(1, ...rows.map(row => row.length));
  const weights = Array.from({ length: count }, (_, column) => {
    const heading = rows[0]?.[column] || '';
    const size = Math.max(heading.length, ...rows.slice(1).map(row => Math.min(60, row[column]?.length || 0)));
    return /^(?:quantity|unit rate|line amount|amount|date|status|unit)$/i.test(heading) ? 15 : Math.max(22, Math.min(48, size));
  });
  const sum = weights.reduce((a, b) => a + b, 0), widths = weights.map(weight => Math.floor(total * weight / sum));
  widths[widths.length - 1] += total - widths.reduce((a, b) => a + b, 0);
  return widths;
}

function table(rows: string[][], total: number, fields = false): string {
  const columns = Math.max(1, ...rows.map(row => row.length));
  const widths = fields ? [Math.floor(total * .36), total - Math.floor(total * .36)] : documentTableWidths(rows, total);
  const signatures = !fields && rows[0]?.some(value => /signature/i.test(value));
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(edge => `<w:${edge} w:val="single" w:sz="4" w:color="D0D7DE"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${borders}</w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(width => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.map((row, i) => {
    const header = !fields && i === 0;
    // Very long edited rows must be allowed to flow over a page; ordinary form rows stay intact.
    const canKeep = row.every(value => value.length < 500);
    return `<w:tr><w:trPr>${canKeep ? '<w:cantSplit/>' : ''}${header ? '<w:tblHeader/>' : signatures ? '<w:trHeight w:val="900" w:hRule="atLeast"/>' : ''}</w:trPr>${Array.from({ length: columns }, (_, c) => {
      const fill = header ? '0D3251' : fields && c === 0 ? 'EAEFF3' : i % 2 === 0 && !fields ? 'F5F7F8' : 'FFFFFF';
      const numeric = !header && !fields && /^(?:quantity|unit rate|line amount|amount)$/i.test(rows[0]?.[c] || '');
      const value = row[c] || '';
      const cell = fields && c === 0 ? `<w:p><w:pPr><w:pStyle w:val="TableText"/></w:pPr>${run(value + ':', '<w:b/><w:color w:val="0D3251"/>')}</w:p>` : cellParagraph(value, header, numeric ? 'right' : 'left');
      return `<w:tc><w:tcPr><w:tcW w:w="${widths[c]}" w:type="dxa"/><w:shd w:fill="${fill}"/><w:vAlign w:val="${signatures && !header ? 'bottom' : 'top'}"/></w:tcPr>${cell}</w:tc>`;
    }).join('')}</w:tr>`;
  }).join('')}</w:tbl><w:p><w:pPr><w:spacing w:after="80" w:line="40" w:lineRule="exact"/></w:pPr></w:p>`;
}
const relationship = (id: string, type: string, target: string) => `<Relationship Id="${id}" Type="${rel}/${type}" Target="${target}"/>`;
const relationships = (body: string) => `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${body}</Relationships>`;

/** Small ZIP writer for a bounded OOXML package. Stored entries need no library, worker or remote service. */
function zip(files: Record<string, string | Uint8Array>): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array<ArrayBuffer>[] = [], directory: Uint8Array<ArrayBuffer>[] = []; let offset = 0;
  const header = (length: number) => new Uint8Array(length);
  for (const [path, content] of Object.entries(files)) {
    const name = utf8.encode(path), bytes = typeof content === 'string' ? utf8.encode(content) : content;
    let crc = 0xffffffff;
    for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
    crc = (crc ^ 0xffffffff) >>> 0;
    const local = header(30 + name.length), a = new DataView(local.buffer);
    a.setUint32(0, 0x04034b50, true); a.setUint16(4, 20, true); a.setUint16(6, 0x800, true); a.setUint16(12, 33, true);
    a.setUint32(14, crc, true); a.setUint32(18, bytes.length, true); a.setUint32(22, bytes.length, true); a.setUint16(26, name.length, true); local.set(name, 30);
    const central = header(46 + name.length), b = new DataView(central.buffer);
    b.setUint32(0, 0x02014b50, true); b.setUint16(4, 20, true); b.setUint16(6, 20, true); b.setUint16(8, 0x800, true); b.setUint16(14, 33, true);
    b.setUint32(16, crc, true); b.setUint32(20, bytes.length, true); b.setUint32(24, bytes.length, true); b.setUint16(28, name.length, true); b.setUint32(42, offset, true); central.set(name, 46);
    parts.push(local, new Uint8Array(bytes)); directory.push(central); offset += local.length + bytes.length;
  }
  const size = directory.reduce((sum, part) => sum + part.length, 0), end = header(22), view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true); view.setUint16(8, directory.length, true); view.setUint16(10, directory.length, true); view.setUint32(12, size, true); view.setUint32(16, offset, true);
  const result = header(offset + size + end.length); let cursor = 0;
  for (const part of [...parts, ...directory, end]) { result.set(part, cursor); cursor += part.length; }
  return result;
}

export function createDocx(document: BrandedDocument, logo?: Uint8Array): Uint8Array<ArrayBuffer> {
  if (!document.title.trim() || utf8.encode(JSON.stringify(document)).length > 1_000_000) throw Error('Provide a document title and keep this export below 1 MB of text.');
  const landscape = document.blocks.some(block => block.kind === 'table' && block.rows.some(row => row.length > 6));
  const textWidth = landscape ? 14570 : 9638;
  let numbering = '';
  const body = document.blocks.map((block, index) => {
    if (block.kind === 'heading') return paragraph(block.text, `<w:pStyle w:val="Heading${block.level}"/>`);
    if (block.kind === 'paragraph') {
      const sectionLead = document.blocks[index - 1]?.kind === 'heading' && ['table', 'fields'].includes(document.blocks[index + 1]?.kind || '');
      return paragraph(block.text, sectionLead ? '<w:keepNext/>' : '');
    }
    if (block.kind === 'fields') return table(block.rows, textWidth, true);
    if (block.kind === 'checklist') return block.items.map(item => paragraph(`${item.checked ? '☑' : '☐'}  ${item.text}`, '<w:ind w:left="300" w:hanging="300"/><w:keepLines/>')).join('');
    if (block.kind === 'list') {
      numbering += `<w:num w:numId="${index + 1}"><w:abstractNumId w:val="${block.ordered ? 1 : 0}"/></w:num>`;
      return block.items.map(item => paragraph(item, `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${index + 1}"/></w:numPr>`)).join('');
    }
    return table(block.rows, textWidth);
  }).join('');
  const styles = envelope('styles', `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="21"/><w:color w:val="111111"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/><w:widowControl/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="TableText"><w:name w:val="Table text"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="19"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="100" w:after="160"/></w:pPr><w:rPr><w:b/><w:sz w:val="38"/><w:color w:val="0D3251"/></w:rPr></w:style>${[1,2,3].map(n => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:keepLines/><w:outlineLvl w:val="${n-1}"/><w:spacing w:before="200" w:after="100"/></w:pPr><w:rPr><w:b/><w:sz w:val="${28-n*2}"/><w:color w:val="0D3251"/></w:rPr></w:style>`).join('')}`);
  const image = logo ? `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="2011680" cy="487680"/><wp:docPr id="1" name="Dreniak Limited logo" descr="Dreniak Limited"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="Dreniak Limited"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="logo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2011680" cy="487680"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>` : paragraph(DOCUMENT_BRAND);
  const parts: Record<string, string | Uint8Array> = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${[['document','document.main'],['styles','styles'],['numbering','numbering'],['header1','header'],['footer1','footer']].map(([name,type]) => `<Override PartName="/word/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${type}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    '_rels/.rels': relationships(relationship('document', 'officeDocument', 'word/document.xml') + '<Relationship Id="core" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'),
    'docProps/core.xml': `<?xml version="1.0" encoding="UTF-8"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(document.title)}</dc:title><dc:creator>${DOCUMENT_BRAND}</dc:creator><dc:description>${xml(document.status || 'Draft for review')}</dc:description></cp:coreProperties>`,
    'word/document.xml': envelope('document', `<w:body>${paragraph(document.title, '<w:pStyle w:val="Title"/>')}${paragraph(document.status || 'Draft for review')}${body}<w:sectPr><w:headerReference w:type="default" r:id="header"/><w:footerReference w:type="default" r:id="footer"/>${landscape ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>'}<w:pgMar w:top="1440" w:right="1134" w:bottom="1134" w:left="1134" w:header="450" w:footer="500"/></w:sectPr></w:body>`),
    'word/styles.xml': styles,
    'word/numbering.xml': envelope('numbering', [0,1].map(i => `<w:abstractNum w:abstractNumId="${i}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${i ? 'decimal' : 'bullet'}"/><w:lvlText w:val="${i ? '%1.' : '•'}"/><w:suff w:val="space"/><w:pPr><w:ind w:left="360" w:hanging="180"/></w:pPr></w:lvl></w:abstractNum>`).join('') + numbering),
    'word/_rels/document.xml.rels': relationships(relationship('styles','styles','styles.xml') + relationship('numbering','numbering','numbering.xml') + relationship('header','header','header1.xml') + relationship('footer','footer','footer1.xml')),
    'word/header1.xml': envelope('hdr', image + paragraph(DOCUMENT_BRAND, '<w:pStyle w:val="TableText"/><w:spacing w:after="0"/>')),
    'word/footer1.xml': envelope('ftr', `<w:p><w:pPr><w:jc w:val="center"/><w:pBdr><w:top w:val="single" w:sz="4" w:color="D0D7DE" w:space="8"/></w:pBdr></w:pPr>${run(`${DOCUMENT_BRAND} — ${document.status || 'Draft for review'} — Page `, '<w:sz w:val="16"/>')}<w:fldSimple w:instr="PAGE">${run('1', '<w:sz w:val="16"/>')}</w:fldSimple>${run(' of ', '<w:sz w:val="16"/>')}<w:fldSimple w:instr="NUMPAGES">${run('1', '<w:sz w:val="16"/>')}</w:fldSimple></w:p>`),
  };
  if (logo) { parts['word/media/dreniak.png'] = logo; parts['word/_rels/header1.xml.rels'] = relationships(relationship('logo','image','media/dreniak.png')); }
  return zip(parts);
}

export async function downloadDocx(name: string, title: string, content: string | BrandedDocument): Promise<void> {
  const response = await fetch('/brand/dreniak-document.png');
  if (!response.ok) throw Error('The document brand asset could not load. Try again when it is available.');
  const logo = new Uint8Array(await response.arrayBuffer());
  if (![137,80,78,71,13,10,26,10].every((byte, i) => logo[i] === byte)) throw Error('The document brand asset is invalid. Try again after refreshing the application.');
  const bytes = createDocx(typeof content === 'string' ? documentContent(title, content) : content, logo);
  const url = URL.createObjectURL(new Blob([bytes], { type: DOCX_MIME }));
  const link = window.document.createElement('a'); link.href = url; link.download = `dreniak-limited-${name.replace(/[^a-z0-9_-]/gi, '-')}.docx`;
  window.document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
