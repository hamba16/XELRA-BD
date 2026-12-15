import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("XELRA brand, ink actions and decision-first dashboard survive themes and lenses", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.locator('.signin-lockup')).toBeVisible();
  // The restored sign-in: the XELRA symbol as its X, "by DRENIAK", and the statement line.
  await expect(page.locator('.signin-symbol')).toHaveAttribute('src', '/brand/xelra/symbol-dark.svg');
  await expect.poll(() => page.locator('.signin-symbol').evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toHaveCSS('color', 'rgb(17, 17, 17)');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in');
  await expect(page.locator('.signin')).toContainText('Live the Future.');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/brand/xelra/favicon.svg');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('16px "Montserrat Variable"'))).toBe(true);
  await page.screenshot({ path: '.validation/brand/signin-desktop.png' });
  const signInScan = await new AxeBuilder({ page }).analyze();
  expect(signInScan.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('region', { name: /Good .* overview/ })).toBeVisible();
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByRole('button', { name: 'XELRA overview' })).toBeVisible();
  await expect(page.locator('.brand-wordmark img')).toHaveAttribute('src', '/brand/xelra/wordmark-dark.svg');
  await expect(page.locator('.morning-tile').first()).toHaveCSS('border-top-left-radius', '18px');
  await expect(page.locator('.morning-tile').first()).toHaveCSS('border-top-right-radius', '18px');
  // Signals precede the persistent decisions, with follow-up beside them and detail in the workbench.
  const hero = await page.locator('.x-hero').boundingBox();
  const board = await page.getByRole('region', { name: 'Morning board' }).boundingBox();
  expect(board!.y).toBeGreaterThan(hero!.y);
  const decisions = await page.locator('.home-focus').boundingBox();
  const pulse = await page.locator('.dashboard-secondary').boundingBox();
  const context = await page.getByRole('region', { name: 'Divisions at a glance' }).boundingBox();
  expect(decisions!.y).toBeGreaterThan(hero!.y);
  expect(Math.abs(decisions!.y - pulse!.y)).toBeLessThan(2);
  expect(context!.y).toBeGreaterThan(decisions!.y);
  await expect(page.getByRole('region', { name: 'Needs attention' })).toBeVisible();
  const workbench = page.getByRole('tablist', { name: 'Home workbench' });
  await workbench.getByRole('tab', { name: 'Activity', exact: true }).click();
  await expect(page.getByRole('region', { name: /^Activity/ })).toBeVisible();
  await expect(page.locator('.home-focus')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Divisions at a glance' })).toBeHidden();
  await workbench.getByRole('tab', { name: 'Overview', exact: true }).click();
  await page.screenshot({ path: '.validation/brand/dashboard-desktop.png', fullPage: true });
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Use light theme' }).click();
    for (const lens of ['Engineering', 'Asset Management', 'Home']) {
      const navigation = page.locator('.rail nav');
      await navigation.getByRole('button', { name: new RegExp(`^${lens}`) }).click();
      await navigation.getByRole('button', { name: /^Requests/ }).click();
      await page.getByRole('button', { name: /Request leave/ }).click();
      const primary = page.getByRole('button', { name: 'Submit', exact: true });
      const colours = await primary.evaluate(button => {
        const css = getComputedStyle(button);
        const probe = document.createElement('span');
        button.append(probe); probe.style.color = 'var(--action)';
        const action = getComputedStyle(probe).color; probe.remove();
        return { actual: css.backgroundColor, image: css.backgroundImage, action };
      });
      // Main actions are one flat ink fill (paper in dark mode; see workspace.spec), or the theme's action colour.
      expect(colours.actual === colours.action || ["rgb(11, 12, 13)", "rgb(241, 238, 232)"].includes(colours.actual) || colours.image !== "none").toBe(true);
      await page.getByRole('button', { name: 'Close draft' }).click();
    }
  }
  await page.screenshot({ path: '.validation/brand/dashboard-dark.png', fullPage: true });
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toBeVisible();
  const commandInput = page.getByLabel('Find a page or action');
  await expect(commandInput).toBeFocused();
  await commandInput.fill('Documents');
  await page.getByRole('dialog').getByRole('button', { name: 'Documents Go to' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documents');
  await expect(page.locator('main')).toBeFocused();
});

test("brand and dashboard reflow at 320px with reduced motion and forced colours", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '.validation/brand/signin-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('region', { name: /Good .* overview/ })).toBeVisible();
  await expect(page.locator('.mobile-nav')).toBeVisible();
  await page.getByLabel(/^Workspace controls:/).click();
  await expect(page.getByRole('radio', { name: 'Asset Management', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: '.validation/brand/dashboard-mobile.png', fullPage: true });
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await expect(page.locator('.dashboard-background')).toBeHidden();
  await expect(page.locator('.topbar')).toHaveCSS('backdrop-filter', 'none');
  await page.locator('.mobile-nav').getByRole('button', { name: 'Find' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Find a page or action')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.mobile-nav').getByRole('button', { name: 'Find' })).toBeFocused();
});
