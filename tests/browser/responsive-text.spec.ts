import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function login(page: Page, profile = 'test-showcase') {
  await page.goto('/');
  await page.getByLabel('Development profile').selectOption(profile);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
}
async function navigate(page: Page, route: string) {
  await page.evaluate(route => { history.pushState({}, '', `/${route}`); dispatchEvent(new PopStateEvent('popstate')); }, route);
  await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}
async function brokenWords(page: Page, selector: string) {
  return page.locator(selector).evaluateAll(elements => elements.flatMap(element => {
    const results: string[] = [], walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement?.closest('[hidden],.sr-only,.visually-hidden')) continue;
      for (const match of (node.textContent || '').matchAll(/[A-Za-z]{4,}/g)) {
        const range = document.createRange(); range.setStart(node, match.index!); range.setEnd(node, match.index! + match[0].length);
        const lines = new Set([...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0).map(rect => Math.round(rect.top)));
        if (lines.size > 1) results.push(match[0]);
      }
    }
    return results;
  }));
}

test('directory roles stay readable through panel widths and enlarged text', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page); await navigate(page, 'people');
  const person = page.getByRole('group', { name: 'People', exact: true }).getByRole('button', { name: /Sample IT Support/ });
  for (const [width, height, scale] of [[1240, 800, 100], [1024, 768, 100], [768, 1024, 100], [844, 390, 100], [390, 844, 100], [320, 740, 200]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(scale => { document.documentElement.style.fontSize = `${scale}%`; }, scale);
    await expect(person).toBeVisible();
    expect(await brokenWords(page, '.people-grid .calm-muted'), `${width}x${height} at ${scale}%`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
});

test('page titles keep complete words at narrow enlarged-text layouts', async ({ page }) => {
  test.setTimeout(120_000);
  const problems: string[] = [];
  for (const [profile, routes] of [['test-showcase', ['inbox','people','projects','engineering','assets','documents','finance','settings']], ['test-it', ['admin','help','settings']]] as const) {
    await login(page, profile);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    for (const route of routes) { await navigate(page, route); problems.push(...(await brokenWords(page, 'main h1')).map(word => `${route}: ${word}`)); }
  }
  expect(problems).toEqual([]);
});

test('financial and request tables preserve whole words within their scroll regions', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  for (const [width, height] of [[768,1024], [1024,768], [320,740]]) {
    await page.setViewportSize({ width, height });
    await navigate(page, 'finance');
    for (const tab of ['Records', 'Payroll', 'Journals']) {
      await page.getByRole('tablist', { name: 'Finance workspace' }).getByRole('tab', { name: tab, exact: true }).click();
      await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
      expect(await brokenWords(page, '.table-wrap th,.table-wrap td'), `${tab} at ${width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    await navigate(page, 'requests');
    expect(await brokenWords(page, '.table-wrap th,.table-wrap td'), `Requests at ${width}`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
});

for (const theme of ['light', 'dark']) test(`content rows, tabs and headings reflow in ${theme} portrait and landscape`, async ({ page }) => {
  test.setTimeout(300_000);
  await login(page);
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
  for (const [width, height, scale] of [[320,740,100], [740,320,100], [768,1024,100], [1024,768,100], [1240,800,100], [1920,1080,100], [2560,1440,100], [320,740,200]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(scale => { document.documentElement.style.fontSize = `${scale}%`; }, scale);
    for (const route of ['inbox', 'people', 'projects', 'assets', 'finance', 'documents', 'settings']) {
      await navigate(page, route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route} ${width}x${height} ${scale}%`).toBe(true);
      expect(await brokenWords(page, '.people-grid .calm-muted,.workbench-tab-label,.calm-panel-head h2,.home-card-head h2,.amg-row-type,.amg-row-survey,.record-cell-label,.figure-tile p'), `${route} ${width}x${height} ${scale}%`).toEqual([]);
      if (route === 'finance') {
        const tabs = page.getByRole('tablist', { name: 'Finance workspace' });
        await tabs.getByRole('tab', { name: 'Overview', exact: true }).focus();
        await page.keyboard.press('End'); await page.keyboard.press('Enter');
        await expect(page.getByRole('tab', { name: 'Reconciliation', exact: true })).toBeFocused();
        await expect(page.getByLabel('Bank CSV')).toBeVisible();
      }
    }
    if (width === 320 || width === 1024) {
      await navigate(page, 'people');
      const scan = await new AxeBuilder({ page }).analyze();
      expect(scan.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
      await page.screenshot({ path: `.validation/responsive-people-${theme}-${width}-${scale}.png`, fullPage: true });
    }
  }
});
