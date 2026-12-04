import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("XELRA brand, ink actions and decision-first dashboard survive themes and lenses", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.locator('.wordmark')).toContainText('XELRA');
  await expect(page.locator('.brand-panel > svg')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('working day');
  await page.screenshot({ path: '.validation/brand/signin-desktop.png' });
  const signInScan = await new AxeBuilder({ page }).analyze();
  expect(signInScan.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
  await page.getByRole('button', { name: 'Authorised access only.' }).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('region', { name: /Good .* overview/ })).toBeVisible();
  await expect(page.locator('main')).toBeFocused();
  const hero = await page.locator('.x-hero-stats').boundingBox();
  const decisions = await page.getByRole('region', { name: 'Decisions' }).boundingBox();
  const actions = await page.getByRole('complementary', { name: 'Shortcuts and updates' }).boundingBox();
  const context = await page.getByRole('region', { name: 'Projects by division' }).boundingBox();
  expect(decisions!.y).toBeGreaterThan(hero!.y);
  expect(Math.abs(decisions!.y - actions!.y)).toBeLessThan(2);
  expect(context!.y).toBeGreaterThan(decisions!.y);
  await expect(page.getByRole('progressbar', { name: /P014 completion/ })).toHaveAttribute('max', '100');
  await page.screenshot({ path: '.validation/brand/dashboard-desktop.png', fullPage: true });
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.locator('.rail nav').getByRole('button', { name: 'Dark mode' }).click();
    for (const lens of ['Engineering', 'Asset Management', 'My view']) {
      const navigation = page.locator('.rail nav');
      await navigation.getByRole('button', { name: new RegExp(`^${lens}`) }).click();
      await navigation.getByRole('button', { name: /^Inbox/ }).click();
      await page.getByRole('button', { name: /Request leave/ }).click();
      const primary = page.getByRole('button', { name: 'Submit', exact: true });
      const colours = await primary.evaluate(button => {
        const css = getComputedStyle(button);
        const probe = document.createElement('span');
        button.append(probe); probe.style.color = 'var(--action)';
        const action = getComputedStyle(probe).color; probe.remove();
        return { actual: css.backgroundColor, image: css.backgroundImage, action };
      });
      expect(colours.actual === colours.action || colours.image !== "none").toBe(true);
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
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Document centre');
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
