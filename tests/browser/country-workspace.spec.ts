import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
// @ts-expect-error Browser-only probe has no declaration file.
import { measure } from '../../scripts/design-omega-probe.mjs';

async function login(page: Page, profile = 'test-showcase') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
}
async function navigate(page: Page, name: string) {
  // The command palette is shared by desktop and narrow layouts.
  await page.keyboard.press('Control+k');
  await page.getByLabel('Find a page or action').fill(name);
  await page.getByRole('dialog').getByRole('button', { name: `${name} Go to`, exact: true }).click();
}
async function settings(page: Page) {
  await navigate(page, 'Settings');
  await page.getByRole('link', { name: 'Countries and Primitives', exact: true }).click();
  const panel = page.locator('#settings-countries');
  await expect(panel.getByRole('heading', { name: 'Country setup completeness', exact: true })).toBeVisible();
  return panel;
}
const countries = [['UG', 'Uganda'], ['KE', 'Kenya'], ['GB', 'United Kingdom']] as const;

test('all three active regions expose ten empty primitives without pre-accepted values', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await login(page);
  const panel = await settings(page);
  await expect(panel.getByLabel('Country', { exact: true }).locator('option')).toHaveText(countries.map(([, name]) => name));
  for (const [code, name] of countries) {
    await panel.getByLabel('Country', { exact: true }).selectOption(code);
    await expect(panel.getByRole('region', { name: `${name} setup completeness`, exact: true })).toBeVisible();
    await expect(panel.getByRole('switch')).toHaveCount(10);
    await expect(panel.locator('[role="switch"][aria-checked="true"]')).toHaveCount(10);
    await expect(panel.getByText('On · values not configured', { exact: true })).toHaveCount(10);
    await expect(panel.getByText('On · owner accepted', { exact: true })).toHaveCount(0);
    await expect(panel.getByText('Active region', { exact: true })).toBeVisible();
    await expect(panel.getByLabel('Company registration number', { exact: true })).toHaveValue('');
    await expect(panel.getByLabel('Tax registration number', { exact: true })).toHaveValue('');
    await expect(panel).not.toContainText(/Kenya.{0,20}(opening|launch)/i);
  }
  await page.getByLabel(/^Workspace controls:/).click();
  await expect(page.getByRole('group', { name: 'Operating region clocks', exact: true }).locator('time')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('country switches save through the simulator and add a visible sample audit event', async ({ page }) => {
  await login(page);
  let panel = await settings(page);
  const vat = () => panel.getByRole('switch', { name: 'VAT enabled for Uganda', exact: true });
  await vat().click();
  await expect(vat()).toHaveAttribute('aria-checked', 'false');
  await expect(panel.getByRole('status').filter({ hasText: 'VAT turned off.' })).toBeVisible();
  await navigate(page, 'Home');
  panel = await settings(page);
  await expect(vat()).toHaveAttribute('aria-checked', 'false');
  await vat().click();
  await expect(vat()).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('link', { name: 'Company controls', exact: true }).click();
  await page.getByRole('button', { name: 'Open audit trail →', exact: true }).click();
  await expect(page.locator('#settings-company')).toContainText('country.primitive_toggled');
  await expect(page.locator('#settings-company')).toContainText('No cryptographic chain check ran');
});

test('registration drafts survive country changes, navigation and blocked storage without crossing profiles', async ({ page }) => {
  await login(page);
  let panel = await settings(page);
  await panel.getByLabel('Tax registration number', { exact: true }).fill('Synthetic Uganda draft');
  await panel.getByLabel('Country', { exact: true }).selectOption('KE');
  await expect(panel.getByLabel('Tax registration number', { exact: true })).toHaveValue('');
  await panel.getByLabel('Tax registration number', { exact: true }).fill('Synthetic Kenya draft');
  // Storage errors must leave in-memory drafts usable through close/navigation.
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === sessionStorage) throw new DOMException('Synthetic blocked storage', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await panel.getByLabel('Registered address', { exact: true }).fill('Synthetic draft address');
  await expect(panel.getByRole('status').filter({ hasText: 'Browser storage is unavailable' })).toBeVisible();
  await navigate(page, 'Home');
  panel = await settings(page);
  await expect(panel.getByLabel('Country', { exact: true })).toHaveValue('KE');
  await expect(panel.getByLabel('Registered address', { exact: true })).toHaveValue('Synthetic draft address');
  await panel.getByLabel('Country', { exact: true }).selectOption('UG');
  await expect(panel.getByLabel('Tax registration number', { exact: true })).toHaveValue('Synthetic Uganda draft');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByLabel('Development profile').selectOption('test-it');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeVisible();
  panel = await settings(page);
  await expect(panel.getByLabel('Tax registration number', { exact: true })).toHaveValue('');
  await panel.getByLabel('Country', { exact: true }).selectOption('KE');
  await expect(panel.getByLabel('Tax registration number', { exact: true })).toHaveValue('');
  await expect(panel.getByLabel('Registered address', { exact: true })).toHaveValue('');
});

test('verification and owner acceptance require explicit review and reset after configuration changes', async ({ page }) => {
  await login(page);
  const panel = await settings(page);
  const row = panel.locator('li').filter({ has: page.getByRole('switch', { name: 'Public holiday calendar enabled for Uganda', exact: true }) });
  await row.getByRole('button', { name: 'Add configuration for Public holiday calendar', exact: true }).click();
  await row.getByLabel('Configuration (JSON)', { exact: true }).fill('{"review_note":"Synthetic calendar reference; no holiday dates supplied"}');
  await row.getByLabel('Authoritative source URL', { exact: true }).fill('https://example.invalid/xelra-country-test');
  await row.getByLabel('Source publication / effective date', { exact: true }).fill('2026-12-01');
  await row.getByRole('button', { name: 'Save unverified configuration', exact: true }).click();
  await expect(row.getByText('On · values need verification', { exact: true })).toBeVisible();
  const verify = row.getByRole('button', { name: 'Record source verification', exact: true });
  const accept = row.getByRole('button', { name: 'Accept for Dreniak', exact: true });
  const reviewed = row.getByRole('checkbox', { name: /^I checked the saved configuration/ });
  await expect(verify).toBeDisabled();
  await expect(accept).toBeDisabled();
  await reviewed.check();
  await verify.click();
  await expect(row.getByText('On · verified', { exact: true })).toBeVisible();
  await expect(accept).toBeDisabled();
  await reviewed.check();
  await accept.click();
  await expect(row.getByText('On · owner accepted', { exact: true })).toBeVisible();
  await row.getByLabel('Configuration (JSON)', { exact: true }).fill('{"review_note":"Revised synthetic calendar reference"}');
  await row.getByRole('button', { name: 'Save unverified configuration', exact: true }).click();
  await expect(row.getByText('On · values need verification', { exact: true })).toBeVisible();
  await expect(row).toContainText('Owner accepted: Not accepted');
});

test('staff cannot reach management-only region or country controls', async ({ page }) => {
  await login(page, 'test-staff');
  await expect(page.getByLabel('Region', { exact: true })).toHaveCount(0);
  await navigate(page, 'Settings');
  await expect(page.getByRole('link', { name: 'Countries and Primitives', exact: true })).toHaveCount(0);
  await expect(page.locator('#settings-countries')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save region', exact: true })).toHaveCount(0);
});

test('personal notification time zone saves independently of the region lens', async ({ page }) => {
  await login(page);
  await page.getByLabel(/^Workspace controls:/).click();
  await page.getByLabel('Region', { exact: true }).selectOption('KE');
  await navigate(page, 'Settings');
  await page.getByRole('link', { name: 'Notifications', exact: true }).click();
  const form = page.getByRole('form', { name: 'Notification time zone', exact: true });
  await form.getByRole('combobox', { name: 'Your time zone', exact: true }).selectOption('Europe/London');
  await form.getByRole('button', { name: 'Save time zone', exact: true }).click();
  await expect(form.getByRole('button', { name: 'Save time zone', exact: true })).toBeDisabled();
  await expect(form.getByRole('combobox', { name: 'Your time zone', exact: true })).toHaveValue('Europe/London');
  await expect(page.getByLabel('Region', { exact: true })).toHaveValue('KE');
  await navigate(page, 'Home');
  await navigate(page, 'Settings');
  await page.getByRole('link', { name: 'Notifications', exact: true }).click();
  await expect(form.getByRole('combobox', { name: 'Your time zone', exact: true })).toHaveValue('Europe/London');
});

test('a saved project region changes the region lens while unassigned projects remain visible', async ({ page }) => {
  await login(page);
  await navigate(page, 'Projects');
  const projects = page.getByRole('group', { name: 'Projects', exact: true });
  await projects.getByRole('button', { name: /P014/ }).click();
  const assignment = page.getByRole('form', { name: 'Assign operating region', exact: true });
  await assignment.getByLabel('Operating region', { exact: true }).selectOption('KE');
  await assignment.getByRole('button', { name: 'Save region', exact: true }).click();
  await expect(assignment.getByLabel('Operating region', { exact: true })).toHaveValue('KE');
  await expect(assignment.getByRole('button', { name: 'Save region', exact: true })).toBeDisabled();
  await page.getByLabel(/^Workspace controls:/).click();
  await page.getByLabel('Region', { exact: true }).selectOption('UG');
  await expect(projects.getByRole('button', { name: /P014/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Kampala infrastructure survey', exact: true })).toHaveCount(0);
  await expect(projects.getByRole('button')).not.toHaveCount(0);
  await page.getByLabel('Region', { exact: true }).selectOption('KE');
  await expect(projects.getByRole('button', { name: /P014/ })).toBeVisible();
  await page.getByLabel('Region', { exact: true }).selectOption('all');
  await expect(projects.getByRole('button', { name: /P014/ })).toBeVisible();
});

test('country settings and clock controls fit 320px in light and dark themes with accessible names and contrast', async ({ page }) => {
  test.setTimeout(90_000);
  await login(page);
  const panel = await settings(page);
  await panel.getByLabel('Country', { exact: true }).selectOption('GB');
  const vat = panel.locator('li').filter({ has: page.getByRole('switch', { name: 'VAT enabled for United Kingdom', exact: true }) });
  await vat.getByRole('button', { name: 'Add rates for VAT', exact: true }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((root, value) => root.setAttribute('data-theme', value), theme);
    await panel.getByLabel('Configuration (JSON)', { exact: true }).focus();
    await expect(panel.getByLabel('Configuration (JSON)', { exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter(item => ['critical', 'serious'].includes(item.impact ?? ''))).toEqual([]);
    const visual = await page.evaluate(measure, { mobile: true }) as { omega: number; details: string[] };
    expect(visual.omega, JSON.stringify(visual)).toBe(0);
  }
});
