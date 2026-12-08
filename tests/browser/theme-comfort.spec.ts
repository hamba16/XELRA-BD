import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function login(page: Page, profile = 'test-showcase') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
}

test('dark is the initial default even on a light system, while explicit theme choices stay profile-scoped', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await login(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const dark = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    return ['--canvas', '--sheet', '--text', '--x-bg', '--x-arc-opacity'].map(name => css.getPropertyValue(name));
  });
  await page.getByRole('button', { name: 'Use light theme', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await login(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await login(page, 'test-staff');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    return ['--canvas', '--sheet', '--text', '--x-bg', '--x-arc-opacity'].map(name => css.getPropertyValue(name));
  })).toEqual(dark);
});

test('muted light settings retain contrast, clear controls and mobile reflow', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1366, height: 900 });
  await login(page);
  await page.getByRole('button', { name: 'Use light theme', exact: true }).click();
  await page.locator('.rail nav').getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('link', { name: 'Appearance', exact: true }).click();
  await expect(page.getByText('Muted stone surfaces', { exact: true })).toBeVisible();
  const palette = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const probe = document.createElement('span');
    document.body.append(probe);
    probe.style.color = 'var(--sheet)';
    const sheet = getComputedStyle(probe).color;
    probe.remove();
    return { sheet, arc: Number(css.getPropertyValue('--x-arc-opacity')), scheme: css.colorScheme };
  });
  const channels = palette.sheet.match(/\d+/g)!.slice(0, 3).map(Number);
  expect(Math.max(...channels)).toBeLessThan(245);
  expect(Math.min(...channels)).toBeGreaterThan(215);
  expect(palette.arc).toBeLessThanOrEqual(.06);
  expect(palette.scheme).toBe('light');
  for (const width of [1366, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole('heading', { name: 'Appearance', exact: true }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('heading', { name: 'Appearance', exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
    await page.screenshot({ path: `.validation/muted-light-settings-${width}.png` });
  }
});
