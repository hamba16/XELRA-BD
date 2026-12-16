import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { docxParts } from '../helpers/docx.mjs';

async function login(page: Page, profile = 'test-director') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
}
async function openLibrary(page: Page) {
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  const button = page.getByRole('button', { name: 'Operating reference library', exact: true });
  await button.click();
  await expect(page.getByRole('heading', { name: 'Operating reference library', exact: true })).toBeVisible();
  return page.locator('.reference-library');
}

test('reference discovery, working-copy download and close/navigation preserve independent drafts without network writes', async ({ page }) => {
  const writes: string[] = [], errors: string[] = [];
  page.on('request', request => { if (!['GET', 'HEAD'].includes(request.method())) writes.push(`${request.method()} ${new URL(request.url()).pathname}`); });
  page.on('pageerror', error => errors.push(error.message));
  await login(page);
  const library = await openLibrary(page);
  await library.getByLabel('Resource type').selectOption('catalogue');
  await library.getByLabel('Reference division').selectOption('AMG');
  await library.getByLabel('Search reference library').fill('service stages');
  await library.getByRole('button', { name: /Asset Management service stages/ }).click();
  await expect(library.getByRole('heading', { name: 'Asset Management service stages', exact: true })).toBeFocused();
  for (const name of ['Understand', 'Manage', 'Invest', 'Digitise', 'Protect', 'Grow']) await expect(library.getByRole('heading', { name, exact: true })).toBeVisible();
  await library.getByRole('button', { name: 'Edit working copy', exact: true }).click();
  const copy = '# Team working copy\n\nPending owner confirmation.\n';
  await library.getByLabel('Editable reference working copy').fill(copy);
  await library.getByRole('button', { name: 'Close resource', exact: true }).click();
  await expect(library.getByRole('button', { name: /Asset Management service stages/ })).toBeFocused();
  await page.getByRole('button', { name: 'Close templates', exact: true }).click();
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  await library.getByRole('button', { name: /Asset Management service stages/ }).click();
  await library.getByRole('button', { name: 'Edit working copy', exact: true }).click();
  await expect(library.getByLabel('Editable reference working copy')).toHaveValue(copy);
  const downloadEvent = page.waitForEvent('download');
  await library.getByRole('button', { name: 'Download working copy', exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('dreniak-limited-asset-management-stages-reference.docx');
  expect(docxParts((await download.path())!)['word/document.xml']).toContain('Pending owner confirmation.');
  await library.getByRole('button', { name: 'Clear reference filters' }).click();
  await library.getByLabel('Search reference library').fill('country setup completeness');
  await library.getByRole('button', { name: /Country setup completeness/ }).click();
  await expect(library.getByRole('heading', { name: 'Active operating regions' })).toBeVisible();
  await expect(library.locator('.reference-detail')).toContainText('Kenya · KE · KES · Africa/Nairobi');
  await expect(library.locator('.reference-detail')).not.toContainText('opening');
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

test('policy reference opens the existing controlled-document editor and does not grant creation to external viewers', async ({ page }) => {
  await login(page);
  let library = await openLibrary(page);
  await library.getByLabel('Resource type').selectOption('policy');
  await library.getByLabel('Search reference library').fill('data protection policy');
  await library.getByRole('button', { name: /Data protection policy/ }).click();
  await library.getByRole('button', { name: 'Edit policy outline' }).click();
  await expect(page.getByRole('heading', { name: 'Data protection policy document', exact: true })).toBeFocused();
  const editor = page.getByLabel('Document content', { exact: true });
  await expect(editor).toHaveValue(/Requires Dreniak legal review/);
  await page.locator('.document-content-editor summary').click();
  await editor.fill('# Director policy draft\n\nRestricted local edits.');
  await page.getByRole('button', { name: 'Use template', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Data protection policy');
  await expect(page.getByLabel('Excerpt', { exact: true })).toHaveValue(/Director policy draft/);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByLabel('Development profile').selectOption('test-auditor');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Documents', exact: true }).click();
  library = await openLibrary(page);
  await library.getByLabel('Search reference library').fill('data protection policy');
  await library.getByRole('button', { name: /Data protection policy/ }).click();
  await library.getByRole('button', { name: 'Edit policy outline' }).click();
  await expect(editor).toHaveValue(/## UK GDPR/);
  await expect(editor).not.toHaveValue(/Director policy draft/);
  await expect(page.getByRole('button', { name: 'Use template', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create draft', exact: true })).toHaveCount(0);
});

test('reference detail and working-copy editor fit narrow and wide viewports with accessible colours', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  const library = await openLibrary(page);
  await library.getByLabel('Search reference library').fill('site inspection reporting');
  await library.getByRole('button', { name: /Site inspection and reporting/ }).click();
  await library.getByRole('button', { name: 'Edit working copy', exact: true }).click();
  for (const width of [320, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.filter(violation => ['critical', 'serious'].includes(violation.impact || ''))).toEqual([]);
    }
  }
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(library.getByLabel('Editable reference working copy')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
