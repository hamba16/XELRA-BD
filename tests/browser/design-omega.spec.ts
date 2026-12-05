import { test, expect, type Page } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
// The browser probe's rules were updated for the calm redesign (glass surfaces, type scale, attention colour).
// @ts-expect-error Browser-only JavaScript probe has no declaration file.
import { measure } from '../../scripts/design-omega-probe.mjs';

const orbit = [
  ['corporate', 'solid', 'light'], ['corporate', 'frosted', 'dark'], ['corporate', 'refract', 'light'],
  ['engineering', 'solid', 'dark'], ['engineering', 'frosted', 'light'], ['engineering', 'refract', 'dark'],
  ['asset', 'solid', 'light'], ['asset', 'frosted', 'dark'], ['asset', 'refract', 'light'],
];
const routes = ['inbox', 'projects', 'engineering', 'assets', 'people', 'documents', 'finance', 'capture', 'help', 'settings'];
const permissions = ['view.combined', 'projects.read', 'documents.read', 'documents.create', 'documents.manage', 'documents.release', 'people.read', 'records.read', 'records.create', 'approvals.read', 'payroll.read', 'expense.depthead', 'projects.manage', 'hr.manage', 'people.manage', 'checklists.manage', 'registers.manage', 'suppliers.manage', 'helpdesk.manage', 'audit.read', 'finance.read', 'finance.manage'];
const profiles = [
  { id: 'omega-combined', name: 'Sample Director', principal: 'staff', divisions: ['ENG', 'AMG'], permissions },
  { id: 'omega-engineering', name: 'Sample Engineering', principal: 'staff', divisions: ['ENG'], permissions: permissions.filter(p => p !== 'view.combined') },
  { id: 'omega-asset', name: 'Sample Asset Management', principal: 'staff', divisions: ['AMG'], permissions: permissions.filter(p => p !== 'view.combined') },
];
async function login(page: Page, profile: typeof profiles[number]) {
  await page.route('**/src/dev/profiles.ts*', route => route.fulfill({ contentType: 'application/javascript', body: `export function loadDevProfiles() { return ${JSON.stringify([profile])}; }` }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Authorised access only.' }).click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.locator('main')).toBeVisible();
}
test('Omega orbit and layout evidence', async ({ browser }) => {
  test.setTimeout(600_000);
  const quick = process.env.XELRA_OMEGA_QUICK === '1';
  const readings: Record<string, unknown>[] = [];
  let total = 0;
  for (const profile of quick ? profiles.slice(0, 1) : profiles) {
    for (const mobile of [false, true]) {
      const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await login(page, profile);
      for (const [index, [section, tier, theme]] of orbit.entries()) {
        if (mobile && ![0, 4, 8].includes(index)) continue;
        if (profile.divisions.length === 1 && section !== 'corporate' && section !== (profile.divisions[0] === 'ENG' ? 'engineering' : 'asset')) continue;
        if (quick && ![0, 1, 4, 8].includes(index)) continue;
        for (const route of routes) {
          if (route === 'engineering' && !profile.divisions.includes('ENG') || route === 'assets' && !profile.divisions.includes('AMG')) continue;
          await page.evaluate(route => { history.pushState({}, '', `/${route}`); dispatchEvent(new PopStateEvent('popstate')); }, route);
          await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
          await page.evaluate(({ section, tier, theme }) => {
            document.documentElement.dataset.theme = theme;
            document.documentElement.dataset.section = section;
            document.documentElement.dataset.glass = tier;
            document.documentElement.dataset.motion = 'reduce';
            document.querySelector('.app-canvas')?.setAttribute('data-section', section);
            window.scrollTo(0, 0);
          }, { section, tier: mobile && tier === 'refract' ? 'frosted' : tier, theme });
          await page.evaluate(() => document.fonts.ready);
          await page.evaluate(async () => {
            await Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {})));
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          });
          const result = await page.evaluate(measure, { mobile }) as { omega: number; details: string[] };
          total += result.omega;
          const diagnostics = result.omega ? await page.evaluate(() => [...document.querySelectorAll('span,button')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent?.trim())).map(e => ({ text: e.textContent?.trim().slice(0, 80), class: e.className, color: getComputedStyle(e).color, background: getComputedStyle(e).backgroundColor }))) : [];
          readings.push({ profile: profile.id, route, mobile, row: index + 1, section, theme, ...result, diagnostics });
          if (process.env.XELRA_OMEGA_CAPTURE && [0, 1].includes(index)) {
            const dir = `docs/upscale/${process.env.XELRA_OMEGA_CAPTURE}`;
            mkdirSync(dir, { recursive: true });
            await page.screenshot({ path: `${dir}/${profile.id}-${route}-${mobile ? 'mobile' : 'desktop'}-${theme}.png`, animations: 'disabled' });
          }
        }
      }
      await context.close();
    }
  }
  mkdirSync('docs/upscale', { recursive: true });
  writeFileSync(`docs/upscale/omega-${quick ? 'quick' : 'full'}.json`, JSON.stringify({ total, count: readings.length, readings }, null, 2));
  console.log(`Omega total ${total} across ${readings.length} renderings`);
  if (process.env.XELRA_OMEGA_REPORT_ONLY !== '1') expect(total).toBe(0);
});
