import { test, expect, type Download, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

async function login(page: Page, profile = 'test-director') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
}

async function openTemplate(page: Page, title: string) {
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await page.getByRole('button', { name: `Edit outline for ${title} template`, exact: true }).click();
}

async function downloadedText(download: Download): Promise<string> {
  const path = await download.path();
  expect(path).not.toBeNull();
  return readFile(path!, 'utf8');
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
  expect(blank.suggestedFilename()).toBe('management-minutes-blank-template.md');
  const blankText = await downloadedText(blank);
  expect(blankText).toContain('# Management meeting minutes');
  expect(blankText).toContain('Status: Draft for review');
  expect(blankText).toContain('[assigned when the document draft is created]');

  await page.getByRole('button', { name: 'Edit outline for Management meeting minutes template', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Management meeting minutes outline', exact: true })).toBeFocused();
  const outline = '# Management meeting minutes\n\n## Actions\nSynthetic inspection follow-up: review the evidence register.\n';
  await page.getByRole('textbox', { name: 'Editable template outline', exact: true }).fill(outline);
  await page.getByRole('combobox', { name: 'Outline download format', exact: true }).selectOption('txt');
  const editedDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download edited outline', exact: true }).click();
  const edited = await editedDownload;
  expect(edited.suggestedFilename()).toBe('management-minutes-draft.txt');
  expect(await downloadedText(edited)).toBe(outline);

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
  await page.getByRole('textbox', { name: 'Editable template outline', exact: true }).fill(outline);
  await page.getByRole('button', { name: 'Close templates', exact: true }).click();
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Editable template outline', exact: true })).toHaveValue(outline);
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
  await expect(page.getByRole('textbox', { name: 'Editable template outline', exact: true })).toHaveValue(outline);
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
  await page.getByRole('textbox', { name: 'Editable template outline', exact: true }).fill('Only the director profile should restore this draft text.');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByLabel('Development profile').selectOption('test-auditor');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
  await openTemplate(page, 'Client document transmittal');
  await expect(page.getByRole('textbox', { name: 'Editable template outline', exact: true })).toHaveValue(/# Client document transmittal/);
  await expect(page.getByRole('textbox', { name: 'Editable template outline', exact: true })).not.toHaveValue(/director profile/);
  await expect(page.getByRole('button', { name: 'New document', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create draft', exact: true })).toHaveCount(0);

  const outline = '# External transmittal outline\n\n[Authorised document references]\n';
  await page.getByRole('textbox', { name: 'Editable template outline', exact: true }).fill(outline);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download edited outline', exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('client-transmittal-draft.md');
  expect(await downloadedText(download)).toBe(outline);
});

test('narrow template editor stays accessible and guards the UTF-8 excerpt limit without losing downloads', async ({ page }) => {
  await login(page);
  await openTemplate(page, 'Site inspection report');
  await page.setViewportSize({ width: 320, height: 812 });
  const outline = page.getByRole('textbox', { name: 'Editable template outline', exact: true });
  await outline.fill('é'.repeat(2049));
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toBeDisabled();
  await expect(page.getByText(/Shorten the outline to use it as an excerpt/)).toBeVisible();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download edited outline', exact: true }).click();
  expect(await downloadedText(await downloadEvent)).toBe('é'.repeat(2049));
  await outline.fill('é'.repeat(2048));
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(violation => ['critical', 'serious'].includes(violation.impact || ''))).toEqual([]);
});
