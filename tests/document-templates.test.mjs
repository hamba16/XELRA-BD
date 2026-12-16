import test from 'node:test';
import assert from 'node:assert/strict';
import { importTypeScript } from './helpers/typescript.mjs';

const templates = await importTypeScript('apps/web/src/document-templates.ts');

test('the catalogue covers core business workflows with usable blank outlines', () => {
  const ids = new Set();
  const allowedTypes = new Set(['RPT', 'DWG', 'LTR', 'CTR', 'VAR', 'QTN', 'PO', 'INV', 'MIN', 'POL', 'FRM', 'CRT', 'OTH']);
  for (const category of templates.TEMPLATE_CATEGORIES) {
    assert.ok(templates.filterDocumentTemplates('', category).length >= 4, `${category} needs several useful starting points`);
  }
  for (const template of templates.DOCUMENT_TEMPLATES) {
    assert.match(template.id, /^[a-z]+(?:-[a-z]+)*$/, 'download names contain no paths');
    assert.equal(ids.has(template.id), false, 'stable draft identifiers must be unique');
    ids.add(template.id);
    assert.ok(allowedTypes.has(template.type));
    assert.ok(template.title.length <= 200);
    const outline = templates.templateOutline(template);
    assert.match(outline, /^# /);
    assert.match(outline, /Status: Draft for review/);
    assert.match(outline, /\[assigned when the document draft is created\]/);
    assert.ok(template.sections.length >= 3);
    assert.ok(templates.documentExcerptBytes(templates.templateDraft(template).p_excerpt) <= templates.DOCUMENT_EXCERPT_BYTES, `${template.id} summary must fit the backend excerpt limit`);
    for (const heading of ['Completion brief', 'Evidence and attachment schedule', 'Actions, exceptions and follow-up', 'Preparation, review and issue']) assert.ok(outline.includes(heading), `${template.id}: ${heading}`);
    assert.doesNotMatch(outline, /https?:\/\/|DRN-(ENG|AMG|COR)-|\b\d+(?:\.\d+)?%|\b(?:UGX|USD)\s*\d/i, 'blank resources do not assign document numbers, destinations or financial assumptions');
  }
});

test('template discovery combines category, title and workflow terms without changing the catalogue', () => {
  assert.deepEqual(templates.filterDocumentTemplates('  SITE   inspection ').map(template => template.id), ['site-inspection', 'site-diary', 'site-instruction', 'engineering-method-statement']);
  assert.deepEqual(templates.filterDocumentTemplates('custody', 'Engineering').map(template => template.id), ['material-test-report']);
  assert.ok(templates.filterDocumentTemplates('custody', 'Asset Management').some(template => template.id === 'asset-custody'));
  assert.ok(templates.filterDocumentTemplates('receipt', 'Finance').some(template => template.id === 'invoice-check'));
  assert.ok(templates.filterDocumentTemplates('offboarding access', 'HR').some(template => template.id === 'offboarding-checklist'));
  assert.deepEqual(templates.filterDocumentTemplates('no matching workflow'), []);
  assert.deepEqual(templates.filterDocumentTemplates(''), templates.DOCUMENT_TEMPLATES);
});

test('template drafts carry only editable metadata and preserve literal outline text', () => {
  const template = templates.DOCUMENT_TEMPLATES.find(template => template.id === 'site-inspection');
  const outline = '# Inspection\n\n[Evidence reference]\n<script>plain text only</script>\n';
  const draft = templates.templateDraft(template, outline);
  assert.deepEqual(draft, { p_title: 'Site inspection report', p_type: 'RPT', p_excerpt: outline });
  assert.equal('p_division' in draft, false, 'a template cannot grant division access');
  assert.equal('p_project' in draft, false, 'a template cannot select an inaccessible project');
  assert.equal('status' in draft, false, 'a template cannot approve or release a document');
  assert.match(templates.templateDraft(template).p_excerpt, /## Observations and evidence/);
});

test('excerpt limits remain enforced while full documents use a separate summary without truncation', () => {
  const template = templates.DOCUMENT_TEMPLATES[0];
  assert.equal(templates.documentExcerptBytes('é'), 2);
  assert.equal(templates.documentExcerptBytes('🛠'), 4);
  assert.equal(templates.templateDraft(template, 'é'.repeat(2048)).p_excerpt.length, 2048);
  assert.doesNotThrow(() => templates.validateDocumentExcerpt('a'.repeat(4096)));
  assert.match(templates.templateDraft(template, 'é'.repeat(2049)).p_excerpt, /catalogue summary/);
  assert.throws(() => templates.validateDocumentExcerpt('a'.repeat(4097)), /4 KB/);
});

test('saved outlines are scoped independently to profile and template', () => {
  const key = templates.templateOutlineStorageKey('profile-a', 'site-inspection');
  assert.notEqual(key, templates.templateOutlineStorageKey('profile-b', 'site-inspection'));
  assert.notEqual(key, templates.templateOutlineStorageKey('profile-a', 'asset-condition'));
  assert.equal(key, templates.templateOutlineStorageKey('profile-a', 'site-inspection'));
});
