import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("XELRA brand, ink actions and decision-first dashboard survive themes and lenses", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.locator('.wordmark')).toContainText('XELRA');
  await expect(page.locator('.brand-panel > svg')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('XELRA');
  await page.screenshot({ path: '.validation/brand/signin-desktop.png' });
  const signInScan = await new AxeBuilder({ page }).analyze();
  expect(signInScan.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
  await page.getByRole('button', { name: 'Authorised access only.' }).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('region', { name: /Good .* overview/ })).toBeVisible();
  await expect(page.locator('main')).toBeFocused();
  // The plan's morning board first, then the decision with what needs attention beside it, then divisions, then activity.
  const hero = await page.locator('.x-hero').boundingBox();
  const board = await page.getByRole('region', { name: 'Morning board' }).boundingBox();
  expect(board!.y).toBeGreaterThan(hero!.y);
  const decisions = await page.locator('.home-focus').boundingBox();
  const pulse = await page.getByRole('region', { name: 'Needs attention' }).boundingBox();
  const context = await page.getByRole('region', { name: 'Divisions at a glance' }).boundingBox();
  const activity = await page.getByRole('region', { name: /^Activity/ }).boundingBox();
  expect(decisions!.y).toBeGreaterThan(hero!.y);
  expect(Math.abs(decisions!.y - pulse!.y)).toBeLessThan(2);
  expect(context!.y).toBeGreaterThan(decisions!.y);
  expect(activity!.y).toBeGreaterThan(context!.y);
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
  await page.getByRole('button', { name: 'Authorised access only.' }).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('region', { name: /Good .* overview/ })).toBeVisible();
  await expect(page.locator('.mobile-nav')).toBeVisible();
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
