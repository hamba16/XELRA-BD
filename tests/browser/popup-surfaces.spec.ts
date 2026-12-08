import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function login(page: Page, theme: 'light' | 'dark', profile = 'test-director') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
  if (theme === 'light') await page.getByRole('button', { name: 'Use light theme', exact: true }).click();
}

async function expectOpaque(panel: Locator) {
  await expect(panel).toBeVisible();
  const surface = await panel.evaluate(element => {
    const css = getComputedStyle(element);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.fillStyle = css.backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return { alpha: context.getImageData(0, 0, 1, 1).data[3], sheen: css.backgroundImage, shadow: css.boxShadow };
  });
  expect(surface.alpha).toBe(255);
  expect(surface.sheen).toContain('linear-gradient');
  expect(surface.shadow).toContain('inset');
}

for (const theme of ['dark', 'light'] as const) for (const width of [1366, 360]) {
  test(`popup surfaces are opaque and scrollbars follow ${theme} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await login(page, theme);
    const context = page.getByLabel(/^Workspace controls:/);
    await context.click();
    await expectOpaque(page.locator('.workspace-controls-panel'));
    await context.press('Escape');

    await page.getByRole('button', { name: 'Find Ctrl K', exact: true }).click();
    const palette = page.getByRole('dialog', { name: 'XELRA command centre', exact: true });
    await expectOpaque(palette);
    const results = palette.locator('.command-results');
    await expect(results).toHaveCSS('scrollbar-width', 'thin');
    const scrollbar = await results.evaluate(element => {
      const css = getComputedStyle(element);
      const probe = document.createElement('span');
      probe.style.color = 'var(--text-muted)';
      element.append(probe);
      const thumb = getComputedStyle(probe).color;
      probe.remove();
      return { actual: css.scrollbarColor, expected: `${thumb} rgba(0, 0, 0, 0)` };
    });
    expect(scrollbar.actual).toBe(scrollbar.expected);
    expect(await results.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
    await page.getByLabel('Find a page or action').press('ArrowDown');
    await page.keyboard.press('End');
    await expect(results.locator('[data-command]').last()).toBeFocused();
    await expect(results.locator('[data-command]').last()).toBeInViewport();
    expect(await results.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    const scan = await new AxeBuilder({ page }).include('.cmdk').analyze();
    expect(scan.violations.filter(item => ['critical', 'serious'].includes(item.impact || ''))).toEqual([]);
    await results.evaluate(element => { element.scrollTop = 0; });
    await page.screenshot({ path: `.validation/popup-${theme}-${width}.png` });
    await page.keyboard.press('Escape');

    await page.locator('.topbar').getByRole('button', { name: 'Notifications', exact: true }).click();
    await expectOpaque(page.getByRole('dialog', { name: 'Your notifications', exact: true }));
    await page.getByRole('button', { name: 'Close notifications', exact: true }).click();
    if (width < 768) {
      await page.locator('.mobile-menu-button').click();
      await expectOpaque(page.getByRole('dialog', { name: 'Workspace navigation', exact: true }));
      await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
    }

    await page.evaluate(() => { history.pushState({}, '', '/documents'); dispatchEvent(new PopStateEvent('popstate')); });
    await page.getByRole('button', { name: 'Read document', exact: true }).first().click();
    await expectOpaque(page.locator('.reader-dialog'));
    await expect(page.locator('.reader-table')).toHaveCSS('scrollbar-width', 'thin');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'thin');
    await page.getByRole('button', { name: 'List', exact: true }).click();
    await expect(page.locator('.table-wrap').first()).toHaveCSS('scrollbar-width', 'thin');
    await expect(page.locator('.rail-scroll')).toHaveCSS('scrollbar-width', 'none');
  });
}

test('account popup remains opaque in both themes on desktop and mobile', async ({ page }) => {
  await login(page, 'dark', 'test-it');
  for (const theme of ['dark', 'light'] as const) {
    if (theme === 'light') await page.getByRole('button', { name: 'Use light theme', exact: true }).click();
    for (const width of [1366, 360]) {
      await page.setViewportSize({ width, height: 740 });
      if (width < 768) {
        await page.getByLabel(/^Workspace controls:/).click();
        await page.locator('.mobile-view-as').click();
      } else {
        await page.locator('.rail-view-as').click();
      }
      await expectOpaque(page.getByRole('dialog', { name: 'View as another person', exact: true }));
      await page.getByRole('button', { name: 'Close View as', exact: true }).click();
    }
  }
});

test('solid preference and forced colours preserve opaque panels and native scroll controls', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('xelra.ui.glass', 'solid'));
  await login(page, 'dark');
  await page.getByRole('button', { name: 'Find Ctrl K', exact: true }).click();
  const palette = page.getByRole('dialog', { name: 'XELRA command centre', exact: true });
  await expect(palette).toHaveCSS('background-color', 'rgb(33, 33, 33)');
  await expect(palette).toHaveCSS('backdrop-filter', 'none');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(palette).toHaveCSS('background-image', 'none');
  await expect(palette.locator('.command-results')).toHaveCSS('scrollbar-color', 'auto');
  await expect(palette.locator('.command-results')).toHaveCSS('scrollbar-width', 'auto');
  await expect(page.locator('.rail-scroll')).toHaveCSS('scrollbar-width', 'auto');
  await page.getByLabel('Find a page or action').press('ArrowDown');
  await page.keyboard.press('End');
  await expect(palette.locator('[data-command]').last()).toBeInViewport();
  await page.keyboard.press('Escape');
});
