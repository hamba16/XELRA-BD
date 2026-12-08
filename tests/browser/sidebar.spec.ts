import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
// @ts-expect-error Browser-only probe has no declaration file.
import { measure } from '../../scripts/design-omega-probe.mjs';

async function login(page: Page, profile = 'test-showcase') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('.rail')).toBeVisible();
}

test('menu scrolls without a scrollbar while profile and sign out remain anchored in both rail sizes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await login(page, 'test-it');
  const rail = page.getByRole('complementary', { name: 'Workspace sidebar' });
  const scroller = rail.locator('.rail-scroll');
  const footer = rail.locator('.rail-bottom');
  await expect(rail.getByRole('button', { name: 'View as Read-only access', exact: true })).toBeVisible();
  await expect(scroller).toHaveCSS('scrollbar-width', 'none');
  for (const collapsed of [false, true]) {
    if (collapsed) await rail.getByRole('button', { name: 'Collapse sidebar' }).click();
    const before = await footer.boundingBox();
    await scroller.hover();
    await page.mouse.wheel(0, 900);
    await expect.poll(() => scroller.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await footer.boundingBox()).toEqual(before);
    const box = await rail.getByRole('button', { name: 'Sign out', exact: true }).boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(640);
    expect(640 - box!.y - box!.height).toBeLessThan(20);
    const last = rail.getByRole('navigation').getByRole('button').last();
    await last.focus();
    await expect(last).toBeInViewport();
    for (const button of await rail.getByRole('button').all()) await expect(button).toHaveAccessibleName(/\S/);
    await page.screenshot({ path: `.validation/sidebar-admin-${collapsed ? 'collapsed' : 'expanded'}.png` });
    await scroller.evaluate(el => { el.scrollTop = 0; });
  }
  await rail.getByRole('button', { name: 'View as Read-only access', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'View as another person', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close View as', exact: true }).click();
  await rail.getByRole('button', { name: 'Search Ctrl K', exact: true }).click();
  await expect(page.getByLabel('Find a page or action')).toBeFocused();
});

test('every menu item has a distinct branded pictogram and follows the selected division lens', async ({ page }) => {
  await login(page);
  const rail = page.locator('.rail');
  const icons = rail.locator('nav .navigation-icon');
  // Inspect all rendered symbols, including operations that formerly reused generic icons.
  const glyphs = await icons.locator('.navigation-glyph').evaluateAll(nodes => nodes.map(node => node.getAttribute('d')));
  expect(new Set(glyphs).size).toBe(glyphs.length);
  await page.getByLabel('Workspace controls', { exact: true }).click();
  for (const [label, identity] of [['Engineering', 'engineering'], ['Asset Management', 'asset'], ['Combined', 'combined']]) {
    await page.getByRole('radiogroup', { name: 'Division', exact: true }).getByRole('radio', { name: label, exact: true }).click();
    await expect(rail).toHaveAttribute('data-identity', identity);
    expect(await icons.evaluateAll(nodes => nodes.every(node => node.getAttribute('data-identity') === nodes[0].getAttribute('data-identity')))).toBe(true);
    await page.screenshot({ path: `.validation/sidebar-${identity}.png` });
  }
});

test('sidebar retains readable controls, focus and brand contrast across themes, forced colours and short heights', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 640 });
  await login(page, 'test-it');
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((el, value) => { el.dataset.theme = value; }, theme);
    for (const collapsed of [false, true]) {
      if (collapsed) await page.getByRole('button', { name: 'Collapse sidebar' }).click();
      const scan = await new AxeBuilder({ page }).analyze();
      expect(scan.violations.filter(v => ['critical', 'serious'].includes(v.impact || ''))).toEqual([]);
      const visual = await page.evaluate(measure, { mobile: false }) as { omega: number; details: string[] };
      expect(visual.omega, JSON.stringify(visual.details)).toBe(0);
    }
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
  }
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1024, height: 480 });
  await page.locator('html').evaluate(el => { el.style.fontSize = '200%'; });
  await page.locator('.rail').getByRole('button', { name: 'Sign out', exact: true }).focus();
  await expect(page.locator('.rail').getByRole('button', { name: 'Sign out', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('mobile navigation sheet uses the same icon set without losing accessible labels', async ({ page }) => {
  await login(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Workspace navigation', exact: true });
  await expect(sheet.locator('nav .navigation-icon')).toHaveCount(await sheet.locator('nav button').count());
  await sheet.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('division-scoped profiles receive their own icon family and corporate profiles the combined family', async ({ page }) => {
  for (const [division, identity] of [['ENG', 'engineering'], ['AMG', 'asset'], ['COR', 'combined']]) {
    const profile = { id: `sidebar-${division}`, name: 'Synthetic navigation profile', principal: 'staff', permissions: ['projects.read'], divisions: [division] };
    await page.route('**/src/dev/profiles.ts*', route => route.fulfill({ contentType: 'application/javascript', body: `export function loadDevProfiles() { return ${JSON.stringify([profile])}; }` }));
    await login(page, profile.id);
    await expect(page.locator('.rail')).toHaveAttribute('data-identity', identity);
    const names = await page.locator('.rail nav button').allTextContents();
    expect(names.includes('Engineering')).toBe(division === 'ENG');
    expect(names.includes('Asset Management')).toBe(division === 'AMG');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    expect(await page.locator('.rail nav .navigation-icon').evaluateAll((nodes, expected) => nodes.every(node => node.getAttribute('data-identity') === expected), identity)).toBe(true);
    await page.unroute('**/src/dev/profiles.ts*');
  }
});

test('expanded sidebar uses one full-width wordmark and collapse switches to the standalone symbol', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 740 });
  await login(page, 'test-it');
  const brand = page.locator('.rail .brand-link');
  const wordmark = brand.locator('.brand-wordmark img');
  const symbol = brand.locator('.brand-mark img');
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((el, value) => { el.dataset.theme = value; }, theme);
    await expect(wordmark).toBeVisible();
    await expect(symbol).toBeHidden();
    await expect.poll(() => wordmark.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const logoBox = await wordmark.boundingBox(), buttonBox = await brand.boundingBox();
    expect(logoBox!.width).toBeGreaterThan(170);
    expect(logoBox!.width).toBeLessThanOrEqual(buttonBox!.width + 1);
    expect(Math.abs(logoBox!.width - buttonBox!.width)).toBeLessThan(2);
    const toggle = await page.getByRole('button', { name: 'Collapse sidebar' }).boundingBox();
    expect(logoBox!.x + logoBox!.width).toBeLessThanOrEqual(toggle!.x);
    await page.screenshot({ path: `.validation/sidebar-logo-expanded-${theme}.png` });
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(wordmark).toBeHidden();
    await expect(symbol).toBeVisible();
    await expect(symbol).toHaveAttribute('src', '/brand/xelra/symbol-dark.svg');
    await expect(brand).toHaveAccessibleName('XELRA overview');
    await page.screenshot({ path: `.validation/sidebar-logo-collapsed-${theme}.png` });
    await brand.click();
    await expect(page).toHaveURL(/\/inbox$/);
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
  }
});
