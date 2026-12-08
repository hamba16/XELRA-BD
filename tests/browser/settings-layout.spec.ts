import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function open(page: Page, route: string) {
  await page.evaluate(route => { history.pushState({}, '', `/${route}`); dispatchEvent(new PopStateEvent('popstate')); }, route);
  await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
}
async function login(page: Page) {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption('test-showcase');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
}

test('settings show one category, support history and retain notification drafts', async ({ page }) => {
  await login(page);
  await open(page, 'settings');
  await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
  await expect(page.locator('.settings-card:visible')).toHaveCount(1);
  await page.getByRole('link', { name: 'Notifications', exact: true }).click();
  await page.getByRole('combobox', { name: 'Your time zone', exact: true }).selectOption('Europe/London');
  await page.getByRole('link', { name: 'Appearance', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Notifications', exact: true })).toBeHidden();
  await expect(page.locator('.settings-card:visible')).toHaveCount(1);
  await page.goBack();
  await expect(page.getByRole('combobox', { name: 'Your time zone', exact: true })).toHaveValue('Europe/London');
  await expect(page.getByRole('link', { name: 'Notifications', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Appearance', exact: true })).toBeVisible();
  await page.reload();
  await page.getByLabel('Development profile').selectOption('test-showcase');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Appearance', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Skip to content', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Appearance', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
});

test('settings categories reflow and retain accessible controls in both themes', async ({ page }) => {
  test.setTimeout(90_000);
  await login(page);
  await open(page, 'settings');
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    for (const width of [1366, 320]) {
      await page.setViewportSize({ width, height: 900 });
      for (const category of ['Profile', 'Appearance', 'Finance visuals', 'Notifications']) {
        if (width === 320) await page.getByRole('combobox', { name: 'Settings category', exact: true }).selectOption({ label: category });
        else await page.getByRole('link', { name: category, exact: true }).click();
        await expect(page.getByRole('heading', { name: category, exact: true })).toBeVisible();
        await expect(page.locator('.settings-card:visible')).toHaveCount(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      const result = await new AxeBuilder({ page }).analyze();
      expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
      await page.screenshot({ path: `.validation/settings-categories-${theme}-${width}.png` });
    }
  }
});

test('project and asset registers use aligned rows and templates use a list', async ({ page }) => {
  await login(page);
  await open(page, 'projects');
  await expect(page.locator('.projects-grid .milestone-line')).toHaveCount(0);
  const projects = page.getByRole('group', { name: 'Projects', exact: true });
  await expect(projects.getByRole('button').first()).toBeVisible();
  await projects.getByRole('button').last().click();
  await expect(projects.getByRole('button').last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('list', { name: 'Project milestones', exact: true })).toBeVisible();
  await open(page, 'assets');
  const assets = page.locator('button.amg-row');
  await expect(assets.first()).toBeVisible();
  const rows = await assets.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
  expect(rows.every(row => row.width > 400)).toBe(true);
  expect(rows.slice(1).every((row, index) => row.y >= rows[index].bottom)).toBe(true);
  await assets.first().click();
  await expect(assets.first()).toHaveAttribute('aria-pressed', 'true');
  await open(page, 'documents');
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  const list = page.getByRole('list', { name: 'Document templates', exact: true });
  await expect(list.getByRole('listitem').first()).toBeVisible();
  await page.setViewportSize({ width: 320, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('combobox', { name: 'Library or project', exact: true }).selectOption({ label: 'Policy library' });
  await expect(page.locator('.doc-toolbar').getByRole('heading', { name: 'Policy library', exact: true })).toBeVisible();
});
