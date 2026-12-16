import { test, expect, type Download, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { docxParts, docxText } from '../helpers/docx.mjs';

async function login(page: Page, profile = 'test-director') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
}

async function openTemplate(page: Page, title: string) {
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await page.getByRole('button', { name: `Preview and edit ${title} template`, exact: true }).click();
  const editor = page.locator('.document-content-editor');
  if (await editor.getAttribute('open') === null) await editor.locator('summary').click();
}

async function downloadedText(download: Download): Promise<string> {
  const path = await download.path();
  expect(path).not.toBeNull();
  docxParts(path!); // Validate the package separately from the visible text structure.
  return docxText(path!);
}

test('template search, blank and edited downloads, and metadata create a document draft', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await page.getByLabel('Search templates', { exact: true }).fill('management meeting');
  await page.getByRole('combobox', { name: 'Template category', exact: true }).selectOption('Engineering');
  await expect(page.getByRole('heading', { name: 'No matching templates', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Template category', exact: true }).selectOption('Corporate & director');
  const catalogue = page.getByRole('region', { name: 'Templates', exact: true });
  await expect(catalogue.getByRole('list', { name: 'Document templates', exact: true }).getByRole('listitem')).toHaveCount(1);

  const blankDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download blank Management meeting minutes template', exact: true }).click();
  const blank = await blankDownload;
  expect(blank.suggestedFilename()).toBe('dreniak-limited-management-minutes-blank-template.docx');
  const blankText = await downloadedText(blank);
  expect(blankText).toContain('Management meeting minutes');
  expect(blankText).toContain('Draft for review');
  expect(blankText).toContain('signature / date');
  expect(blankText).toContain('[assigned when the document draft is created]');

  await page.getByRole('button', { name: 'Preview and edit Management meeting minutes template', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Management meeting minutes document', exact: true })).toBeFocused();
  await page.locator('.document-content-editor summary').click();
  const outline = '# Management meeting minutes\n\n## Actions\nSynthetic inspection follow-up: review the evidence register.\n';
  await page.getByLabel('Document content', { exact: true }).fill(outline);
  const editedDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download DOCX', exact: true }).click();
  const edited = await editedDownload;
  expect(edited.suggestedFilename()).toBe('dreniak-limited-management-minutes-draft.docx');
  expect(await downloadedText(edited)).toContain('Synthetic inspection follow-up: review the evidence register.');

  await page.getByRole('button', { name: 'Use template', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Management meeting minutes');
  await expect(page.getByLabel('Document type', { exact: true })).toHaveValue('MIN');
  await expect(page.getByRole('textbox', { name: 'Excerpt', exact: true })).toHaveValue(outline);
  await page.getByLabel('Title', { exact: true }).fill('Template-created coordination minutes');
  await page.getByLabel('Project', { exact: true }).fill('P014');
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'Template-created coordination minutes' });
  await expect(row).toContainText('Draft');
  await expect(row).toContainText('MIN');
  await expect(page.getByText('Draft created. Attach the file, then submit it for review.', { exact: true })).toBeVisible();
});

test('template drafts and the blank draft survive switching, close and navigation independently', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'New document', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Unfinished blank draft');
  await page.getByRole('textbox', { name: 'Excerpt', exact: true }).fill('Keep the original blank draft text.');

  await openTemplate(page, 'Site inspection report');
  const outline = '# Site inspection\n\nSynthetic evidence reference: inspection-42.\n';
  await page.getByLabel('Document content', { exact: true }).fill(outline);
  await page.getByRole('button', { name: 'Close templates', exact: true }).click();
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await expect(page.getByLabel('Document content', { exact: true })).toHaveValue(outline);
  await page.getByRole('button', { name: 'Use template', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Edited inspection draft');
  await page.getByRole('textbox', { name: 'Excerpt', exact: true }).fill('The document excerpt was edited after choosing its outline.');
  await page.getByRole('button', { name: 'Close new document', exact: true }).click();
  await page.getByRole('button', { name: 'New document', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Edited inspection draft');

  await page.locator('.rail nav').getByRole('button', { name: /^Home(?: \d+)?$/ }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Edited inspection draft');
  await expect(page.getByRole('textbox', { name: 'Excerpt', exact: true })).toHaveValue('The document excerpt was edited after choosing its outline.');

  await openTemplate(page, 'Asset condition survey');
  await page.getByRole('button', { name: 'Use template', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Asset condition survey');
  await page.getByLabel('Title', { exact: true }).fill('Separate asset survey draft');
  await openTemplate(page, 'Site inspection report');
  await expect(page.getByLabel('Document content', { exact: true })).toHaveValue(outline);
  await page.getByRole('button', { name: 'Use template', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Edited inspection draft');
  await expect(page.getByRole('textbox', { name: 'Excerpt', exact: true })).toHaveValue('The document excerpt was edited after choosing its outline.');
  await page.getByRole('button', { name: 'Use blank document', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Unfinished blank draft');
  await expect(page.getByRole('textbox', { name: 'Excerpt', exact: true })).toHaveValue('Keep the original blank draft text.');
});

test('external viewers can edit and download generic outlines without document creation or another profile draft', async ({ page }) => {
  await login(page);
  await openTemplate(page, 'Client document transmittal');
  await page.getByLabel('Document content', { exact: true }).fill('Only the director profile should restore this draft text.');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByLabel('Development profile').selectOption('test-auditor');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
  await openTemplate(page, 'Client document transmittal');
  await expect(page.getByLabel('Document content', { exact: true })).toHaveValue(/# Client document transmittal/);
  await expect(page.getByLabel('Document content', { exact: true })).not.toHaveValue(/director profile/);
  await expect(page.getByRole('button', { name: 'New document', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create draft', exact: true })).toHaveCount(0);

  const outline = '# External transmittal outline\n\n[Authorised document references]\n';
  await page.getByLabel('Document content', { exact: true }).fill(outline);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download DOCX', exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('dreniak-limited-client-transmittal-draft.docx');
  expect(await downloadedText(download)).toContain('[Authorised document references]');
});

test('narrow template editor stays accessible and separates full document and excerpt limits without losing downloads', async ({ page }) => {
  await login(page);
  await openTemplate(page, 'Site inspection report');
  await page.setViewportSize({ width: 320, height: 812 });
  const outline = page.getByLabel('Document content', { exact: true });
  await outline.fill('é'.repeat(2049));
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toBeEnabled();
  await expect(page.getByText(/short catalogue summary/)).toBeVisible();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download DOCX', exact: true }).click();
  expect(await downloadedText(await downloadEvent)).toContain('é'.repeat(2049));
  await outline.fill('é'.repeat(2048));
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(violation => ['critical', 'serious'].includes(violation.impact || ''))).toEqual([]);
});

test('full template content is separate from the summary and survives returning to its draft', async ({ page }) => {
  await login(page);
  await openTemplate(page, 'Site inspection report');
  const content = '# Detailed inspection\n\n' + 'Evidence retained in full.\n'.repeat(250) + 'Final verification entry.';
  await page.getByLabel('Document content', { exact: true }).fill(content);
  await page.getByRole('button', { name: 'Use template', exact: true }).click();
  await expect(page.getByLabel('Excerpt', { exact: true })).toHaveValue(/catalogue summary/);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download full branded DOCX' }).click();
  expect(await downloadedText(await pending)).toContain('Final verification entry.');
  await openTemplate(page, 'Site inspection report');
  await expect(page.getByLabel('Document content', { exact: true })).toHaveValue(content);
});

test('template download reports unavailable branding and permits retry without losing content', async ({ page }) => {
  await login(page);
  await openTemplate(page, 'Site inspection report');
  await page.getByLabel('Document content', { exact: true }).fill('# Retry draft\n\nRetain this content.');
  await page.route('**/brand/dreniak-document.png', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.getByRole('button', { name: 'Download DOCX', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('brand asset could not load');
  await page.unroute('**/brand/dreniak-document.png');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download DOCX', exact: true }).click();
  expect(await downloadedText(await pending)).toContain('Retain this content.');
});

test('latest working template is opt-in and never silently replaces saved content', async ({ page }) => {
  await login(page);
  await openTemplate(page, 'Purchase order draft');
  const content = page.getByLabel('Document content', { exact: true });
  await content.fill('# Existing purchase order\n\nKeep my negotiated wording.');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Reset to latest template' }).click();
  await expect(content).toHaveValue(/Keep my negotiated wording/);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Reset to latest template' }).click();
  await expect(content).toHaveValue(/\| Quantity \| Unit rate \| Line amount \|/);
  const preview = page.getByRole('region', { name: 'Branded document preview' });
  await expect(preview.locator('dl')).not.toHaveCount(0);
  await expect(preview.getByRole('columnheader', { name: 'Quantity', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(violation => ['critical', 'serious'].includes(violation.impact || ''))).toEqual([]);
});

test('financial reports default to branded Word and retain an explicit CSV data option', async ({ page }) => {
  await login(page, 'test-showcase');
  await page.locator('.rail nav').getByRole('button', { name: 'Finance', exact: true }).click();
  await page.getByRole('tab', { name: 'Records', exact: true }).click();
  await expect(page.getByLabel('Export visible records format')).toHaveValue('docx');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export visible records', exact: true }).click();
  const download = await pending, parts = docxParts((await download.path())!);
  expect(download.suggestedFilename()).toMatch(/^dreniak-limited-.+\.docx$/);
  expect(parts['word/document.xml']).toContain('<w:tbl>');
  expect(parts['word/footer1.xml']).toContain('Dreniak Limited');
  expect(parts['word/document.xml']).toContain('Field transport');
});
