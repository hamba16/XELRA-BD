import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, isAbsolute, sep } from 'node:path';
import { importTypeScript } from './helpers/typescript.mjs';
import { docxParts } from './helpers/docx.mjs';
const content = await importTypeScript('apps/web/src/document-content.ts');
const writer = await importTypeScript('apps/web/src/document-docx.ts');
const catalogue = await importTypeScript('apps/web/src/document-templates.ts');
const references = await importTypeScript('apps/web/src/reference/library.ts');
const logo = readFileSync('apps/web/public/brand/dreniak-document.png');
function clean(directory) {
  assert.ok(isAbsolute(directory) && directory.startsWith(tmpdir() + sep) && directory.includes('xelra-docx-'));
  rmSync(directory, { recursive: true, force: true });
}

test('every template and reference produces a complete branded OOXML package', () => {
  const directory = mkdtempSync(join(tmpdir(), 'xelra-docx-'));
  try {
    const resources = [...catalogue.DOCUMENT_TEMPLATES.map(t => [t.id, t.title, catalogue.templateOutline(t)]),
      ...references.REFERENCE_LIBRARY.map(r => [`reference-${r.id}`, r.title, references.referenceOutline(r)])];
    for (const [id, title, source] of resources) {
      const path = join(directory, `${id}.docx`), model = content.documentContent(title, source);
      writeFileSync(path, writer.createDocx(model, logo));
      const parts = docxParts(path);
      assert.match(parts['word/header1.xml'], /Dreniak Limited/);
      assert.match(parts['word/footer1.xml'], /Dreniak Limited/);
      assert.match(parts['word/footer1.xml'], /w:instr="PAGE"/);
      assert.match(parts['word/styles.xml'], /w:styleId="Heading1"/);
      assert.doesNotMatch(parts['word/_rels/document.xml.rels'], /TargetMode="External"/);
      assert.ok(model.blocks.length >= 6, id);
      assert.ok(parts['word/document.xml'].includes('w:sectPr'), id);
    }
  } finally { clean(directory); }
});

test('DOCX preserves full Unicode content, escapes markup and uses real tables and lists', () => {
  const directory = mkdtempSync(join(tmpdir(), 'xelra-docx-content-'));
  try {
    const source = `# Evidence\n\n## Findings\n<script>& literal text\n${'é'.repeat(5000)}\n- Recorded evidence\n\n| Reference | Owner |\n| --- | --- |\n| A | Pending |`;
    const path = join(directory, 'evidence.docx');
    writeFileSync(path, writer.createDocx(content.documentContent('Evidence', source), logo));
    const parts = docxParts(path), body = parts['word/document.xml'];
    assert.ok(body.includes('é'.repeat(5000)));
    assert.match(body, /&lt;script&gt;&amp; literal text/);
    assert.match(body, /<w:tbl>/); assert.match(body, /<w:tblHeader\/>/); assert.match(body, /<w:numPr>/);
    assert.throws(() => content.documentContent('Large', 'a'.repeat(content.DOCUMENT_CONTENT_LIMIT + 1)), /256 KB/);
  } finally { clean(directory); }
});

test('wide report tables use landscape pages and reject oversized document models', () => {
  const bytes = writer.createDocx({ title: 'Journal report', blocks: [{ kind: 'table', rows: [Array.from({ length: 10 }, (_, i) => `Column ${i + 1}`), Array(10).fill('Verified source')] }] }, logo);
  assert.ok(new TextDecoder().decode(bytes).includes('w:orient="landscape"'));
  assert.throws(() => writer.createDocx({ title: 'Too large', blocks: [{ kind: 'paragraph', text: 'a'.repeat(1_000_001) }] }), /1 MB/);
});
