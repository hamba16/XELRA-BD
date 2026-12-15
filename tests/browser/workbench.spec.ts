import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { resolve } from 'node:path';

const fixture = `/@fs/${resolve('tests/browser/fixtures/workbench.html').replaceAll('\\', '/')}`;
async function login(page: Page, profile = 'test-director') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
}
test('workbench uses manual keyboard activation, skips disabled tabs and retains isolated drafts', async ({ page }) => {
  await page.goto(fixture);
  const tabs = page.getByRole('tablist', { name: 'Test workbench' });
  const draft = tabs.getByRole('tab', { name: /Draft 0 Saved locally/ });
  await expect(draft).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByLabel('Record filter')).toHaveCount(0);
  await expect(page.getByText('Disabled content must not mount')).toHaveCount(0);
  await page.getByLabel('Draft note').fill('Keep my unsaved draft');
  await draft.focus(); await page.keyboard.press('ArrowRight');
  const records = tabs.getByRole('tab', { name: 'Authorised records' });
  await expect(records).toBeFocused();
  await expect(draft).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(records).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Activations: 1')).toBeVisible();
  await expect(page.getByRole('tabpanel', { name: 'Authorised records' })).toBeVisible();
  await page.keyboard.press('Home'); await page.keyboard.press('Space');
  await expect(page.getByText('Activations: 2')).toBeVisible();
  await expect(page.getByLabel('Draft note')).toHaveValue('Keep my unsaved draft');
  await records.click();
  // A permission refresh can remove the currently focused tab without a pointer action.
  await page.getByRole('button', { name: 'Toggle permission' }).evaluate(button => button.click());
  await expect(records).toHaveCount(0);
  await expect(page.getByLabel('Record filter')).toHaveCount(0);
  await expect(draft).toHaveAttribute('aria-selected', 'true');
  await expect(draft).toBeFocused();
  await page.getByRole('button', { name: 'Change profile' }).click();
  await expect(page.getByLabel('Draft note')).toHaveValue('');
  await page.getByRole('button', { name: 'Toggle empty' }).click();
  await expect(tabs).toHaveCount(0);
});

test('overflow controls and keyboard reveal stay inside the tab track in both directions', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(fixture);
  const tabs = page.getByRole('tablist', { name: 'Test workbench' });
  for (const direction of ['ltr', 'rtl']) {
    await tabs.evaluate((node, dir) => { node.dir = dir; }, direction);
    await tabs.getByRole('tab').first().focus();
    await page.keyboard.press('End');
    const last = tabs.getByRole('tab').last();
    await expect(last).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('tabpanel', { name: 'Documents and evidence' })).toBeVisible();
    const visible = await last.evaluate(node => { const box = node.getBoundingClientRect(), parent = node.parentElement!.getBoundingClientRect(); return box.left >= parent.left - 1 && box.right <= parent.right + 1; });
    expect(visible).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press('Home');
    await expect(tabs.getByRole('tab').first()).toBeFocused();
  }
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(tabs.getByRole('tab', { selected: true })).toHaveCSS('outline-style', 'solid');
  await expect(tabs.getByRole('tab', { selected: true })).toHaveCSS('outline-width', '2px');
});

test('Home workbench keeps decisions visible, scopes records and opens document evidence', async ({ page }) => {
  await login(page);
  const tabs = page.getByRole('tablist', { name: 'Home workbench' });
  await expect(page.getByRole('region', { name: 'Priorities and follow-up' })).toBeVisible();
  await expect(page.locator('.dashboard-primary .approval-card').first()).toBeVisible();
  await tabs.getByRole('tab', { name: /^Records/ }).click();
  await expect(page.getByRole('region', { name: 'Projects in view' })).toBeVisible();
  await expect(page.locator('.dashboard-primary .approval-card').first()).toBeVisible();
  await tabs.getByRole('tab', { name: /^Evidence/ }).click();
  const evidence = page.getByRole('region', { name: 'Document evidence' });
  await expect(evidence).toBeVisible();
  await expect(evidence).toHaveCSS('backdrop-filter', 'none');
  await evidence.getByRole('button', { name: /^Open / }).nth(1).click();
  await expect(page).toHaveURL(/\/documents\?document=/);
});

test('an unsent decision reason survives a lens change while the same request stays in view', async ({ page }) => {
  await login(page);
  const card = page.locator('.dashboard-primary .approval-card').first();
  await card.getByRole('button', { name: 'Send back', exact: true }).click();
  const reason = card.getByRole('textbox');
  await reason.fill('Please attach the missing receipt.');
  await page.getByLabel(/^Workspace controls:/).click();
  await page.getByRole('radio', { name: 'Engineering', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(reason).toHaveValue('Please attach the missing receipt.');
  await page.getByRole('tablist', { name: 'Home workbench' }).getByRole('tab', { name: /^Records/ }).click();
  await expect(page.getByRole('region', { name: 'Projects in view' })).not.toContainText('Lakeside property assessment');
  await expect(reason).toHaveValue('Please attach the missing receipt.');
});

test('Finance keeps a draft while switching panels and hides company tabs for staff', async ({ page }) => {
  await login(page);
  await page.locator('.rail nav').getByRole('button', { name: 'Finance', exact: true }).click();
  const tabs = page.getByRole('tablist', { name: 'Finance workspace' });
  await tabs.getByRole('tab', { name: 'Records', exact: true }).click();
  const form = page.getByRole('form', { name: 'New financial draft', exact: true });
  await form.getByLabel('Title', { exact: true }).fill('Unsubmitted expense');
  await tabs.getByRole('tab', { name: 'Payroll', exact: true }).click();
  await expect(form).toBeHidden();
  await tabs.getByRole('tab', { name: 'Records', exact: true }).click();
  await expect(form.getByLabel('Title', { exact: true })).toHaveValue('Unsubmitted expense');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByLabel('Development profile').selectOption('test-staff');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Pay and claims', exact: true }).click();
  await expect(tabs.getByRole('tab')).toHaveText(['Records', 'Payroll']);
  await expect(page.getByRole('form', { name: 'New financial draft' }).getByLabel('Title', { exact: true })).toHaveValue('');
});

for (const theme of ['light', 'dark']) test(`dashboard and physical tabs reflow in ${theme}`, async ({ page }) => {
  test.setTimeout(90_000);
  await login(page);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(width => { document.documentElement.style.fontSize = width === 320 ? '200%' : ''; }, width);
    const tabs = page.getByRole('tablist', { name: 'Home workbench' });
    for (const name of ['Overview', 'Records', 'Activity', 'Evidence']) {
      await tabs.getByRole('tab', { name: new RegExp(`^${name}`) }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
    await tabs.getByRole('tab', { name: 'Overview', exact: true }).click();
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; (document.activeElement as HTMLElement)?.blur(); window.scrollTo(0, 0); });
    await page.screenshot({ path: `.validation/workbench-${theme}-${width}.png`, fullPage: true });
  }
});
