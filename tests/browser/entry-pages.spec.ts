import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { build } from 'vite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

async function holdWorkspace(page: Page, failFirst = false) {
  await page.route('**/src/dev/samples.ts', route => route.fulfill({
    contentType: 'application/javascript',
    body: `import { createSampleBackend as original } from '/src/dev/samples.ts?entry-original';
      export function createSampleBackend(profile) {
        const backend = original(profile); let attempts = 0;
        return { ...backend, async load(country) {
          await new Promise(resolve => window.addEventListener('release-workspace-load', resolve, { once: true }));
          if (${failFirst} && attempts++ === 0) throw new Error('The connection was interrupted. Please try again.');
          return backend.load(country);
        } };
      }`,
  }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Opening your workspace…' })).toBeVisible();
}

async function releaseWorkspace(page: Page) {
  await page.evaluate(() => dispatchEvent(new Event('release-workspace-load')));
}

async function checkLayout(page: Page, centred = true) {
  await page.evaluate(() => document.fonts.ready);
  const panel = await page.locator('.entry-panel').boundingBox();
  const viewport = page.viewportSize()!;
  expect(panel).not.toBeNull();
  expect(Math.abs(panel!.x + panel!.width / 2 - viewport.width / 2)).toBeLessThan(2);
  if (centred) expect(Math.abs(panel!.y + panel!.height / 2 - viewport.height / 2)).toBeLessThan(2);
  expect(panel!.width).toBeLessThanOrEqual(576);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([]);
}

test('workspace loading is centred, accessible and responsive in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1366, height: 900 });
  await holdWorkspace(page);
  await expect(page.getByRole('status')).toContainText('Opening your workspace');
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  await checkLayout(page);
  await page.screenshot({ path: '.validation/entry-loading-desktop.png' });
  await expect(page.locator('.entry-loader span')).toHaveCSS('animation-name', 'entry-loading');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Sign out', exact: true })).toHaveCSS('outline-style', 'solid');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.entry-loader span')).toHaveCSS('animation-name', 'none');
  await page.setViewportSize({ width: 320, height: 640 });
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
    await checkLayout(page);
  }
  await page.screenshot({ path: '.validation/entry-loading-mobile.png' });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await checkLayout(page, false);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
  await releaseWorkspace(page);
  await expect(page.locator('.rail')).toHaveCount(0);
});

test('workspace failure offers a working retry and completes into the workspace', async ({ page }) => {
  await holdWorkspace(page, true);
  await releaseWorkspace(page);
  await expect(page.getByRole('alert')).toContainText('The connection was interrupted.');
  await expect(page.locator('.entry-loader')).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('status')).toContainText('Opening your workspace');
  await releaseWorkspace(page);
  await expect(page.locator('.rail-bottom strong')).toHaveText('Sample Director');
  await expect(page.locator('.entry-page')).toHaveCount(0);
});

test('session restoration uses the entry layout and returns to sign-in when ready', async ({ page }) => {
  await page.route('**/src/auth.tsx', async route => {
    const source = await (await route.fetch()).text();
    const reactImport = source.match(/from\s+("[^"\n]+\/react\.js[^"\n]*")/);
    if (!reactImport) throw new Error('React module import missing from auth fixture');
    await route.fulfill({
    contentType: 'application/javascript',
    body: `import React from ${reactImport[1]};
      const { useState, useEffect } = React;
      export const authEnabled = true, authConfigured = true, syntheticAuth = false;
      export function AuthenticationProvider({ children }) { return children; }
      export function useAuthentication() {
        const [isLoading, setLoading] = useState(true);
        useEffect(() => {
          const finish = () => setLoading(false);
          window.addEventListener('session-ready', finish);
          return () => window.removeEventListener('session-ready', finish);
        }, []);
        return { isLoading, isAuthenticated: false, isPasswordRecovery: false, error: '', user: null };
      }`,
    });
  });
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Checking your session…');
  await checkLayout(page);
  await page.evaluate(() => dispatchEvent(new Event('session-ready')));
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
});

test('built 404 keeps its theme, assets and recovery link under the production CSP without JavaScript', async ({ browser, baseURL }) => {
  const output = mkdtempSync(join(tmpdir(), 'xelra-entry-'));
  try {
    await build({ logLevel: 'silent', build: { outDir: output } });
    const html = readFileSync(join(output, '404.html'), 'utf8');
    expect(html).toMatch(/href="\/assets\/[^"\s]+\.css"/);
    expect(html).not.toContain('/src/');
    expect(html).not.toContain('<script');
    const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
    const csp = config.headers.flatMap((rule: { headers: { key: string; value: string }[] }) => rule.headers)
      .find((header: { key: string }) => header.key === 'Content-Security-Policy').value;
    const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce', viewport: { width: 1366, height: 900 } });
    const page = await context.newPage();
    const failures: string[] = [];
    page.on('requestfailed', request => failures.push(request.url()));
    await page.route('**/assets/*', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ body: readFileSync(join(output, path)), contentType: path.endsWith('.css') ? 'text/css' : 'font/woff2' });
    });
    await page.route('**/projects/unknown/nested', route => route.fulfill({ status: 404, contentType: 'text/html', headers: { 'Content-Security-Policy': csp }, body: html }));
    const response = await page.goto(`${baseURL}/projects/unknown/nested`);
    expect(response!.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.locator('.entry-page')).toHaveCSS('display', 'grid');
    await expect(page.locator('html')).toHaveCSS('font-family', /Montserrat/);
    const panel = await page.locator('.entry-panel').boundingBox();
    expect(Math.abs(panel!.x + panel!.width / 2 - 683)).toBeLessThan(2);
    expect(Math.abs(panel!.y + panel!.height / 2 - 450)).toBeLessThan(2);
    await page.screenshot({ path: '.validation/entry-404-desktop.png' });
    await page.keyboard.press('Tab');
    const link = page.getByRole('link', { name: 'Go to XELRA overview' });
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('outline-style', 'solid');
    await page.setViewportSize({ width: 320, height: 640 });
    await expect(page.locator('.entry-panel')).toBeInViewport();
    await page.screenshot({ path: '.validation/entry-404-mobile.png' });
    expect(failures).toEqual([]);
    await link.click();
    await expect(page).toHaveURL(`${baseURL}/`);
    await context.close();
  } finally {
    if (!output.startsWith(join(tmpdir(), 'xelra-entry-'))) throw new Error('Unexpected temporary build path');
    rmSync(output, { recursive: true, force: true });
  }
});

test('404 supports light, dark and enlarged text at narrow widths', async ({ page }) => {
  await page.goto('/404.html');
  await page.setViewportSize({ width: 320, height: 640 });
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
    await checkLayout(page);
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await checkLayout(page, false);
  await page.getByRole('link', { name: 'Go to XELRA overview' }).click();
  await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
});
