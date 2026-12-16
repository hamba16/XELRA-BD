import test from 'node:test';
import assert from 'node:assert/strict';
import { importTypeScript } from './helpers/typescript.mjs';
const { documentContent } = await importTypeScript('apps/web/src/document-content.ts');
const { createDocx, documentTableWidths } = await importTypeScript('apps/web/src/document-docx.ts');
const { DOCUMENT_TEMPLATES, templateOutline } = await importTypeScript('apps/web/src/document-templates.ts');

test('every actual template contains a purposeful working record and compact review fields', () => {
  assert.equal(DOCUMENT_TEMPLATES.length, 55);
  for (const template of DOCUMENT_TEMPLATES) {
    const source = templateOutline(template), model = documentContent(template.title, source);
    assert.ok(model.blocks.some(block => block.kind === 'fields'), `${template.id}: fillable labelled fields`);
    assert.ok(model.blocks.some(block => block.kind === 'table'), `${template.id}: working schedule or responsibilities`);
    const headings = model.blocks.filter(block => block.kind === 'heading').map(block => block.text);
    assert.equal(new Set(headings).size, headings.length, `${template.id}: no duplicate sections`);
    for (const block of model.blocks.filter(block => block.kind === 'table')) {
      assert.ok(block.rows[0].length <= 4, `${template.id}: readable portrait columns`);
      assert.ok(block.rows.slice(1).every(row => row.length === block.rows[0].length), `${template.id}: aligned cells`);
    }
    if (template.category === 'Policy drafts') {
      assert.match(source, /Proposed procedure/);
      assert.match(source, /Draft; not adopted/);
    }
  }
  const expected = {
    'supplier-quotation': ['Supplier comparison', 'Comparable scope', 'Selected supplier'],
    'purchase-order': ['Quantity', 'Unit rate', 'Line amount', 'Order total'],
    'snag-list': ['precise location', 'Defect', 'Reinspection and closure'],
    'asset-custody': ['serial reference', 'receiving custodian', 'Return condition'],
    'client-transmittal': ['Document number / title', 'Revision / release', 'acknowledgement'],
    'offboarding-checklist': ['Actual outcome / date', 'Verification reference', 'requested revocation'],
  };
  for (const [id, phrases] of Object.entries(expected)) {
    const source = templateOutline(DOCUMENT_TEMPLATES.find(template => template.id === id));
    for (const phrase of phrases) assert.ok(source.includes(phrase), `${id}: ${phrase}`);
  }
});

test('fields, checked states, separate lists and separate tables retain their meaning', () => {
  const document = documentContent('Working record', '# Working record\nOwner: [Role]\nDate: [Date]\n\n- [ ] Evidence: pending\n- [x] Source checked\n\n1. First procedure\n\n1. Separate procedure\n\n| Record | Result |\n| --- | --- |\n| A \\| B | Pending |\n\n| Other | State |\n| --- | --- |\n| C | Open |');
  assert.deepEqual(document.blocks.map(b => b.kind), ['fields', 'checklist', 'list', 'list', 'table', 'table']);
  assert.deepEqual(document.blocks[0].rows, [['Owner', '[Role]'], ['Date', '[Date]']]);
  assert.deepEqual(document.blocks[1].items, [{ text: 'Evidence: pending', checked: false }, { text: 'Source checked', checked: true }]);
  assert.equal(document.blocks[4].rows[1][0], 'A | B');
});

test('Word layout preserves width, readable table styles, sign space and pagination controls', () => {
  const rows = [['Item / specification / unit', 'Quantity', 'Unit rate', 'Line amount'], ['A long description of the work and its acceptance criterion', '2', '5', '10']];
  const widths = documentTableWidths(rows, 9638);
  assert.equal(widths.reduce((a,b) => a+b, 0), 9638);
  assert.ok(widths[0] > widths[1]);
  const xml = new TextDecoder().decode(createDocx({ title: 'Order', blocks: [{ kind: 'table', rows }, { kind: 'table', rows: [['Role', 'Name', 'Signature / date'], ['Prepared by', '[Name]', '[Sign when complete]']] }] }));
  for (const expected of ['w:tblHeader', 'w:cantSplit', 'w:val="TableText"', 'w:val="900"', 'w:hRule="atLeast"', 'w:val="right"', 'w:instr="NUMPAGES"', 'w:keepNext', 'w:widowControl']) assert.ok(xml.includes(expected), expected);
  assert.ok(!xml.includes('w:hRule="exact"'), 'rows can grow when the template is filled');
  const long = new TextDecoder().decode(createDocx({ title: 'Long record', blocks: [{ kind: 'table', rows: [['Evidence'], ['Long edited evidence. '.repeat(100)]] }] }));
  assert.match(long, /<w:trPr><\/w:trPr>/, 'long body rows may flow over pages');
});
