import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function login(page: Page) {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption('test-showcase');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('.topbar')).toBeVisible();
}

test('compact header keeps every control available without expanding the strip', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await login(page);
  const header = page.locator('.topbar');
  const context = page.getByLabel(/^Workspace controls:/);
  const height = (await header.boundingBox())!.height;
  await page.screenshot({ path: '.validation/compact-header-desktop.png' });
  // The supplied header occupies 180px; less than 45px exceeds a 75% reduction.
  expect(height).toBeLessThan(45);
  const closedScan = await new AxeBuilder({ page }).include('.topbar').analyze();
  expect(closedScan.violations.filter(item => ['critical', 'serious'].includes(item.impact || ''))).toEqual([]);
  await expect(page.getByRole('radiogroup', { name: 'Division', exact: true })).toBeHidden();
  await context.focus();
  await context.press('Enter');
  await expect(page.getByRole('group', { name: 'Workspace context', exact: true })).toBeVisible();
  const openScan = await new AxeBuilder({ page }).include('.topbar').analyze();
  expect(openScan.violations.filter(item => ['critical', 'serious'].includes(item.impact || ''))).toEqual([]);
  expect((await header.boundingBox())!.height).toBe(height);
  const divisions = page.getByRole('radiogroup', { name: 'Division', exact: true });
  await divisions.getByRole('radio', { name: 'Combined', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(divisions.getByRole('radio', { name: 'Engineering', exact: true })).toHaveAttribute('aria-checked', 'true');
  await divisions.getByRole('radio', { name: 'Asset Management', exact: true }).click();
  await expect(context).toContainText('Asset Management');
  await page.getByLabel('Region', { exact: true }).selectOption('KE');
  await expect(page.getByLabel('Region', { exact: true })).toHaveValue('KE');
  const clocks = page.getByRole('group', { name: 'Operating region clocks', exact: true });
  await expect(clocks.locator('time')).toHaveCount(3);
  for (const city of ['Kampala', 'Nairobi', 'London']) await expect(clocks.getByText(city, { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(context).toBeFocused();
  await expect(clocks).toBeHidden();
  await header.getByRole('button', { name: 'Find Ctrl K', exact: true }).click();
  await expect(page.getByLabel('Find a page or action')).toBeFocused();
  await page.keyboard.press('Escape');
  await context.click();
  await header.getByRole('button', { name: 'Notifications', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Workspace context', exact: true })).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Your notifications', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close notifications', exact: true }).click();
  await header.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page).toHaveURL(/\/settings/);
  await header.getByRole('button', { name: 'Use light theme', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('compact header and context panel reflow at 320px, enlarged text and both themes', async ({ page }) => {
  await login(page);
  await page.setViewportSize({ width: 320, height: 740 });
  const header = page.locator('.topbar');
  const context = page.getByLabel(/^Workspace controls:/);
  expect((await header.boundingBox())!.height).toBeLessThanOrEqual(44);
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((root, value) => { root.dataset.theme = value; }, theme);
    await context.click();
    const panel = page.getByRole('group', { name: 'Workspace context', exact: true });
    await expect(panel).toBeVisible();
    await page.getByLabel('Region', { exact: true }).selectOption('UG');
    await expect(page.getByRole('radio', { name: 'Asset Management', exact: true })).toBeInViewport();
    await expect(page.getByRole('group', { name: 'Operating region clocks', exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const scan = await new AxeBuilder({ page }).include('.topbar').analyze();
    expect(scan.violations.filter(item => ['critical', 'serious'].includes(item.impact || ''))).toEqual([]);
    await page.getByLabel('Region', { exact: true }).press('Escape');
    await expect(context).toBeFocused();
  }
  await context.click();
  await page.screenshot({ path: '.validation/compact-header-mobile.png' });
  await context.press('Escape');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await context.click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const overflow = await page.locator('.workspace-controls-panel').evaluate(el => el.scrollWidth > el.clientWidth);
  expect(overflow).toBe(false);
  await page.getByLabel('Region', { exact: true }).focus();
  await expect(page.getByLabel('Region', { exact: true })).toBeInViewport();
  await page.getByRole('group', { name: 'Operating region clocks', exact: true }).locator('time').last().scrollIntoViewIfNeeded();
  await expect(page.getByRole('group', { name: 'Operating region clocks', exact: true }).locator('time').last()).toBeInViewport();
  for (const button of await header.locator('button:visible, summary:visible').all()) {
    await expect(button).toHaveAccessibleName(/\S/);
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({ path: '.validation/compact-header-mobile-enlarged.png' });
});
