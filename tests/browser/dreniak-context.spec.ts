import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import type { Profile } from '../../apps/web/src/data';

const profiles: Profile[] = JSON.parse(readFileSync('apps/web/src/dev/sample-profiles.json', 'utf8'));

async function login(page: Page, id = 'dev-central-director') {
  await page.route('**/src/dev/profiles.ts*', route => route.fulfill({
    contentType: 'application/javascript',
    body: `export function loadDevProfiles() { return ${JSON.stringify(profiles)}; }`,
  }));
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(id);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
}

async function navigate(page: Page, name: string) {
  if (page.viewportSize()!.width < 768) {
    await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
    await page.getByRole('dialog', { name: 'Workspace navigation', exact: true }).getByRole('button', { name, exact: true }).click();
  } else {
    await page.locator('.rail nav').getByRole('button', { name, exact: true }).click();
  }
}

test('division and combined views retain linked sample records, totals and review questions at desktop and narrow widths', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page);
  for (const width of [1440, 360]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const lens of ['Engineering', 'Asset Management', 'Combined']) {
      await navigate(page, 'Projects');
      await page.getByLabel(/^Workspace controls:/).click();
      await page.getByRole('radiogroup', { name: 'Division', exact: true }).getByRole('radio', { name: lens, exact: true }).click();
      await page.keyboard.press('Escape');
      // The project register has its own division filter, independent of the shell lens.
      await expect(page.getByRole('group', { name: 'Projects', exact: true }).getByRole('button')).toHaveCount(2);
      if (width === 1440) await expect(page.locator('.rail-profile-role')).toHaveText(lens === 'Asset Management' ? 'Asset Management oversight' : 'Both divisions · Asset oversight');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `.validation/dreniak-${width}-${lens.replaceAll(' ', '-').toLowerCase()}.png` });
    }
    await page.getByRole('button', { name: /P014.*Kampala infrastructure survey/ }).click();
    const project = page.getByRole('region', { name: 'Project details', exact: true });
    await expect(project).toContainText('Which survey levels and drawing revision support the proposed drainage alignment?');
    await project.getByRole('button', { name: 'Milestones', exact: true }).click();
    await expect(project.getByText('Drainage options review', { exact: true })).toBeVisible();
    await expect(project).toContainText('UGX 24,000,000');
    await navigate(page, 'Engineering');
    await expect(page.getByRole('region', { name: 'Delivery board' })).toContainText('P014');
    await navigate(page, 'Asset Management');
    const portfolio = page.getByRole('region', { name: 'Portfolio register' });
    await expect(portfolio.locator('.amg-card')).toHaveCount(7);
    await expect(page.getByText('UGX 13.18bn')).toBeVisible();
    await portfolio.getByRole('button', { name: /Lakeside residential block B/ }).click();
    const asset = page.getByRole('region', { name: 'Asset details', exact: true });
    await expect(asset).toContainText('Roof membrane blistering over stair core. Monitor.');
    await expect(asset).toContainText('Has the affected area changed since the previous inspection, and should the next review be brought forward?');
    await expect(asset).toContainText('Munyonyo, Kampala');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `.validation/dreniak-${width}-block-b.png` });
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations.filter(item => ['critical', 'serious'].includes(item.impact || ''))).toEqual([]);
    await portfolio.getByRole('button', { name: /Lakeside residential block A/ }).click();
    await expect(asset).toContainText('Minor façade staining on the east elevation.');
    await expect(asset).not.toContainText('Roof membrane');
    await navigate(page, 'Projects');
    await page.getByRole('button', { name: /P022.*Lakeside property assessment/ }).click();
    await expect(page.getByRole('region', { name: 'Project details', exact: true })).toContainText('UGX 12,000,000');
    await navigate(page, 'Documents');
    await expect(page.getByText('DRN-ENG-P014-DWG-0003-R02', { exact: true })).toBeVisible();
    await page.getByRole('row').filter({ hasText: 'DRN-ENG-P014-DWG-0003-R02' }).getByRole('button', { name: 'View history', exact: true }).click();
    await expect(page.getByRole('complementary', { name: 'Document details' })).toContainText('Northern bypass culvert, general arrangement');
    await navigate(page, 'Field reports');
    await expect(page.getByRole('region', { name: 'Synced field reports' })).toContainText('Synthetic site note: confirm drainage levels');
  }
});

test('profile remits preserve synthetic names and restricted adviser and legal navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page, 'dev-engineering-director');
  for (const [id, remit] of [
    ['dev-engineering-director', 'Divisional delivery review'],
    ['dev-engineering-pro-consultant', 'Senior technical adviser'],
    ['dev-legal-consultant', 'Corporate · Planned legal role'],
  ]) {
    if (id !== 'dev-engineering-director') {
      await page.getByRole('button', { name: 'Sign out', exact: true }).click();
      await page.getByLabel('Development profile').selectOption(id);
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
    }
    await expect(page.locator('.rail-profile-name')).toHaveText(profiles.find(profile => profile.id === id)!.name);
    await expect(page.locator('.rail-profile-role')).toHaveText(remit);
    await expect(page.locator('.app')).toHaveAttribute('data-impersonating', 'false');
    await expect(page.getByRole('radio', { name: 'Combined', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^View as/ })).toHaveCount(0);
    if (id !== 'dev-engineering-director') {
      await expect(page.locator('.rail nav').getByRole('button', { name: 'Projects', exact: true })).toHaveCount(0);
      await navigate(page, 'Documents');
      await expect(page.getByRole('button', { name: 'New document', exact: true })).toHaveCount(id === 'dev-legal-consultant' ? 0 : 1);
    }
  }
});
