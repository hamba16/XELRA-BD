import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { importTypeScript } from './helpers/typescript.mjs';
const library = await importTypeScript('apps/web/src/reference/library.ts');
const checklists = await importTypeScript('apps/web/src/reference/checklists.ts');
const documents = await importTypeScript('apps/web/src/document-templates.ts');
const reports = await importTypeScript('apps/web/src/reference/reports.ts');
const entries = library.REFERENCE_LIBRARY;

test('versioned reference inventory covers the requested workflows without accepted business data', () => {
  assert.match(library.REFERENCE_VERSION, /^2026-12-08\.\d+$/);
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
  assert.equal(entries.filter(entry => entry.kind === 'checklist').length, 22);
  assert.equal(entries.filter(entry => entry.kind === 'policy').length, 13);
  assert.equal(entries.filter(entry => entry.kind === 'report').length, 21);
  assert.equal(entries.filter(entry => entry.kind === 'catalogue').length, 19);
  for (const entry of entries) {
    assert.match(entry.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.equal(entry.ownerAccepted, false);
    assert.ok(entry.summary && entry.owner && entry.source && entry.sections.length >= 2);
    assert.ok(entry.sections.every(section => section.heading && section.items.length));
    const outline = library.referenceOutline(entry);
    assert.match(outline, /Owner acceptance: pending/);
    assert.match(outline, /defaults pending Dreniak confirmation/);
    assert.doesNotMatch(outline, /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
  }
});
test('checklist starters preserve roles evidence and due prompts within actual RPC limits', () => {
  const kinds = new Set(['onboarding', 'offboarding', 'staff-audit', 'site-incident', 'quality', 'appraisal', 'project', 'asset']);
  for (const reference of checklists.CHECKLIST_REFERENCES) {
    assert.ok(reference.steps.length >= 4 && reference.steps.length <= 100);
    assert.ok(kinds.has(reference.kind));
    const draft = checklists.checklistDraft(reference), tasks = draft.tasks.split('\n');
    assert.equal(tasks.length, reference.steps.length);
    assert.equal(draft.p_title, reference.title);
    assert.equal(draft.p_kind, reference.kind);
    assert.equal('p_division' in draft, false, 'a resource cannot select scope or grant access');
    assert.equal('p_owner' in draft, false, 'a reference role is not an assigned person');
    for (const [index, task] of tasks.entries()) {
      assert.ok(task.length <= 300);
      assert.ok(task.includes(reference.steps[index].evidence));
      assert.ok(task.includes(reference.steps[index].ownerRole));
      assert.ok(task.includes(reference.steps[index].due));
    }
    assert.ok(Buffer.byteLength(JSON.stringify(tasks)) <= 32768);
  }
  assert.throws(() => checklists.checklistTaskText({ title: 'x'.repeat(301), ownerRole: '', evidence: '', due: '' }), /limit/);
});
test('policy skeletons are editable controlled-document drafts with separate jurisdiction review headings', () => {
  for (const resource of entries.filter(entry => entry.kind === 'policy')) {
    const document = documents.DOCUMENT_TEMPLATES.find(item => item.id === resource.documentTemplateId);
    assert.equal(document.type, 'POL');
    assert.equal(document.category, 'Policy drafts');
    assert.match(document.description, /requires Dreniak legal review/);
    const outline = documents.templateOutline(document);
    assert.match(outline, /Draft; not adopted/);
    assert.match(outline, /Director approval/);
    assert.ok(documents.documentExcerptBytes(documents.templateDraft(document, outline).p_excerpt) <= 4096);
  }
  const privacy = documents.templateOutline(documents.DOCUMENT_TEMPLATES.find(item => item.id === 'data-protection-policy'));
  for (const heading of ['Uganda DPPA', 'Kenya Data Protection Act 2019', 'UK GDPR']) assert.ok(privacy.includes(`## ${heading}`));
});
test('division content preserves sourced stages and covers engineering and asset deliverables', () => {
  const asset = entries.find(entry => entry.id === 'asset-management-stages');
  assert.deepEqual(asset.sections.map(section => section.heading), ['Understand', 'Manage', 'Invest', 'Digitise', 'Protect', 'Grow']);
  assert.equal(entries.find(entry => entry.id === 'engineering-sectors').sections.length, 5);
  for (const id of ['site-inspection', 'material-test-report', 'site-diary', 'engineering-progress', 'technical-query', 'site-instruction', 'snag-list', 'completion-certificate', 'design-review-record', 'engineering-method-statement', 'asset-register-extract', 'asset-condition-report', 'lifecycle-cost-summary', 'asset-business-case', 'asset-risk-assessment', 'asset-procurement-cover', 'assurance-cycle-report', 'lease-summary', 'valuation-note', 'portfolio-review-pack']) {
    assert.ok(documents.DOCUMENT_TEMPLATES.some(item => item.id === id), id);
  }
  assert.match(documents.templateOutline(documents.DOCUMENT_TEMPLATES[0]), /DRN-\[division\]-\[project\]-\[type\]-\[sequence\]-R\[revision\]/);
});
test('Amendment 1 country and ladder reference defaults never claim enabled configuration', () => {
  const country = library.referenceOutline(entries.find(entry => entry.id === 'country-readiness'));
  assert.match(country, /One Dreniak Limited entity/);
  assert.match(country, /three active regions/);
  assert.doesNotMatch(country, /Kenya.*opening|Kenya readiness|Kenya launch/i);
  assert.match(country, /nothing pre-accepted/);
  const ladder = library.referenceOutline(entries.find(entry => entry.id === 'approval-ladder-defaults'));
  assert.match(ladder, /never seeded live thresholds/);
  assert.match(ladder, /effective-dated/);
  assert.match(ladder, /Directors and Finance Manager/);
  const rules = reports.REPORT_REFERENCE_RULES.join(' ');
  assert.match(rules, /on or nearest before the report date/);
  assert.match(rules, /Never change transaction amounts/);
  for (const report of reports.REPORT_DEFINITIONS) assert.ok(report.columns.length >= 5 && report.calculation.length > 80 && report.evidence.length > 50);
});
test('reference filters compose without leaking out-of-scope content and draft keys isolate profiles', () => {
  assert.deepEqual(library.filterReferenceLibrary(''), entries);
  assert.ok(library.filterReferenceLibrary('  calibration   evidence ', 'checklist', 'AMG').some(item => item.id === 'calibration-control'));
  assert.ok(library.filterReferenceLibrary('', 'policy', 'ENG').length === 0);
  assert.ok(library.filterReferenceLibrary('', 'report', 'AMG').every(item => item.kind === 'report' && item.division === 'AMG'));
  assert.notEqual(library.referenceDraftKey('a', 'leave-policy'), library.referenceDraftKey('b', 'leave-policy'));
  assert.notEqual(library.referenceDraftKey('a', 'leave-policy'), library.referenceDraftKey('a', 'finance-policy'));
});
test('reference code has no backend auth queue or transport dependencies', () => {
  const files = readdirSync('apps/web/src/reference').filter(file => file.endsWith('.ts')).map(file => `apps/web/src/reference/${file}`);
  files.push('apps/web/src/ReferenceLibrary.tsx', 'apps/web/src/ChecklistReferencePicker.tsx');
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    assert.doesNotMatch(content, /from\s+['"][^'"]*(?:\/data|\/auth|\/queue|\/dev\/|supabase)[^'"]*['"]|\bfetch\s*\(|\bbackend\s*\.|\bXMLHttpRequest\b/, file);
  }
});
