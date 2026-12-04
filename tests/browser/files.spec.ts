import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function login(page: import('@playwright/test').Page, profile = 'test-director') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Authorised access only.' }).click({ clickCount: 3 });
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
}
test('document filters, keyboard access and create drafts survive navigation', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Documents', exact: true }).click();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'New document', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Saved inspection draft');
  await page.getByRole('combobox', { name: 'Document status', exact: true }).selectOption('released');
  await page.getByRole('button', { name: /^Inbox(?: \d+)?$/ }).first().click();
  await page.getByRole('button', { name: 'Documents', exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Saved inspection draft');
  await expect(page.getByRole('combobox', { name: 'Document status', exact: true })).toHaveValue('released');
  await page.getByRole('combobox', { name: 'Document status', exact: true }).selectOption('all');
  await page.getByRole('button', { name: 'Create draft', exact: true }).click();
  await page.getByLabel('Find by number or title').fill('Saved inspection draft');
  const region = page.getByRole('region', { name: 'Scrollable records' });
  await expect(region.getByRole('row')).toHaveCount(2);
  await region.focus(); await page.keyboard.press('j');
  await expect(region.getByRole('button', { name: 'View history' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('complementary', { name: 'Document details' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(v => ['critical', 'serious'].includes(v.impact || ''))).toEqual([]);
  await page.screenshot({ path: '.validation/documents-private-files-mobile.png', fullPage: true });
});

test('upload control retains exact bytes and reservation after failure and remount, then clears only after confirmation', async ({ page }) => {
  await page.goto('/');
  // Isolated component with an injected transport: no auth or provider calls.
  await page.evaluate(async () => {
    const source = await (await fetch('/src/main.tsx')).text();
    const reactPath = source.match(/from\s+["']([^"']*\/react\.js[^"']*)["']/)?.[1];
    const domPath = source.match(/from\s+["']([^"']*\/react-dom_client\.js[^"']*)["']/)?.[1];
    if (!reactPath || !domPath) throw Error('Vite React entry points were not found.');
    const reactModule = await import(reactPath), domModule = await import(domPath);
    const React = reactModule.default || reactModule, { createRoot } = domModule.default || domModule;
    const { default: Upload } = await import('/src/DocumentUpload.tsx');
    const host = document.createElement('section'); host.id = 'upload-test'; host.setAttribute('aria-label', 'Upload test'); document.body.append(host);
    const root = createRoot(host);
    let fail = true;
    const props = { profile: { id: 'browser-upload-owner', name: 'Sample', principal: 'staff', permissions: [], divisions: [] },
      document: { id: '20000000-0000-4000-8000-000000000001', doc_no: 'DRN-ENG-P014-RPT-0001-R00', title: 'Test', status: 'draft', division: 'ENG', project: 'P014', revision: 0, upload_id: null },
      onSaved: () => { host.dataset.saved = 'true'; },
      deliver: async (file: { id: string; sha256: string; blob: Blob }) => {
        host.dataset.upload = file.id; host.dataset.sha = file.sha256;
        if (await file.blob.text() !== '%PDF-1.4\nBrowser retry fixture') throw Error('Wrong saved bytes');
        if (fail) { fail = false; throw Error('Connection lost. File kept on this device.'); }
      } };
    root.render(React.createElement(Upload, props));
    const remount = document.createElement('button'); remount.textContent = 'Remount upload'; remount.onclick = () => root.render(React.createElement(Upload, { ...props, key: 'restored' })); host.after(remount);
  });
  const control = page.locator('#upload-test');
  await control.locator('input[type=file]').setInputFiles({ name: 'retry.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nBrowser retry fixture') });
  await control.getByRole('button', { name: 'Upload saved file' }).click();
  await expect(control.getByRole('alert')).toContainText('Connection lost');
  const upload = await control.getAttribute('data-upload');
  await page.getByRole('button', { name: 'Remount upload' }).click();
  await expect(control.getByText('retry.pdf', { exact: true })).toBeVisible();
  await control.getByRole('button', { name: 'Upload saved file' }).click();
  await expect(control).toHaveAttribute('data-saved', 'true');
  await expect(control).toHaveAttribute('data-upload', upload!);
  await expect(control.getByText('File verified and attached.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('xelra-document-upload:browser-upload-owner:20000000-0000-4000-8000-000000000001'))).toBeNull();
});

test('field photo capture compresses and retains bytes offline then exposes one synced report', async ({ page, context }) => {
  await login(page);
  await page.getByRole('button', { name: 'Field reports', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Synced field reports' })).toBeVisible();
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 20; c.height = 20; const x = c.getContext('2d')!; x.fillStyle = '#336699'; x.fillRect(0, 0, 20, 20); return c.toDataURL('image/png').split(',')[1]; });
  await context.setOffline(true);
  await page.getByLabel('What happened on site?', { exact: true }).fill('Photo queue delivery');
  await page.getByLabel('Site photos (optional, up to six)').setInputFiles({ name: 'site.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.getByRole('button', { name: 'Save on this device', exact: true }).click();
  await expect(page.getByRole('button', { name: /1 on this phone/ })).toBeVisible();
  await context.setOffline(false);
  const history = page.getByRole('region', { name: 'Synced field reports' });
  await expect(history.getByText('Photo queue delivery', { exact: true })).toBeVisible();
  await expect(history.getByRole('article')).toHaveCount(1);
  const download = page.waitForEvent('download'); await history.getByRole('button', { name: 'Download site.jpg' }).click();
  expect((await download).suggestedFilename()).toBe('site.jpg');
});
