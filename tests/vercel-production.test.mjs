import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const authSource = readFileSync(new URL('../apps/web/src/auth.tsx', import.meta.url), 'utf8');
const dataSource = readFileSync(new URL('../apps/web/src/data.ts', import.meta.url), 'utf8');
const viteConfig = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const browserConfig = readFileSync(new URL('../playwright.config.ts', import.meta.url), 'utf8');
const buildCheck = readFileSync(new URL('../infrastructure/scripts/app-build-check.mjs', import.meta.url), 'utf8');
const fileWorkerConfig = readFileSync(new URL('../workers/edge/wrangler.production.toml', import.meta.url), 'utf8');

test('Vercel serves known SPA paths without swallowing unknown paths or assets', () => {
  const rewrite = path => config.rewrites.find(rule => new RegExp(`^${rule.source}$`).test(path))?.destination;
  for (const path of ['/inbox', '/projects', '/people', '/documents', '/finance', '/settings', '/capture', '/help', '/admin', '/auth/callback', '/auth/callback/', '/work-orders', '/maintenance', '/procurement', '/inventory', '/real-estate', '/profiles']) {
    assert.equal(rewrite(path), '/index.html', path);
  }
  for (const path of ['/missing-page', '/projects/not-a-route', '/assets/missing.js', '/api/private']) {
    assert.equal(rewrite(path), undefined, path);
  }
  assert.equal(config.framework, null, 'do not inject a framework-wide SPA fallback');
});

test('Vercel production keeps the app unindexed and caches only fingerprinted assets immutably', () => {
  const headers = path => Object.fromEntries(config.headers
    .filter(rule => new RegExp(`^${rule.source}$`).test(path))
    .flatMap(rule => rule.headers.map(header => [header.key, header.value])));
  for (const path of ['/', '/settings', '/404.html', '/sw.js']) {
    assert.equal(headers(path)['Cache-Control'], 'no-cache');
    assert.match(headers(path)['X-Robots-Tag'], /noindex/);
    assert.equal(headers(path)['X-Frame-Options'], 'DENY');
    assert.match(headers(path)['Content-Security-Policy'], /frame-ancestors 'none'/);
    assert.match(headers(path)['Content-Security-Policy'], /(?:^|;)\s*frame-src blob:(?:;|$)/, 'private PDF previews may use local blobs, never remote frames');
  }
  assert.equal(headers('/assets/index-123.js')['Cache-Control'], 'public, max-age=31536000, immutable');
  assert.equal(headers('/release.txt')['Cache-Control'], 'no-store');
});

test('local sample profiles retain synthetic identities and restricted external and IT scopes', () => {
  const profiles = JSON.parse(readFileSync(new URL('../apps/web/src/dev/sample-profiles.json', import.meta.url), 'utf8'));
  assert.equal(profiles.length, 18);
  assert.deepEqual([...new Set(profiles.flatMap(profile => profile.roleCodes))].sort(), [
    'auditor', 'central_director', 'client', 'contractor', 'director_eng',
    'finance_manager', 'finance_officer', 'hr_lead', 'it_admin', 'platform_support', 'staff',
  ]);
  assert.equal(new Set(profiles.map(profile => profile.id)).size, profiles.length);
  for (const profile of profiles) {
    assert.match(profile.id, /^dev-/);
    assert.match(profile.name, /^Sample /);
    if (['client', 'contractor', 'auditor'].includes(profile.principal)) assert.deepEqual(profile.permissions, []);
    if (profile.principal === 'it_admin') {
      if (profile.roleCodes.includes('it_admin')) assert.ok(profile.permissions.includes('ops.read'));
      if (profile.roleCodes.includes('platform_support')) {
        assert.deepEqual(profile.permissions, ['impersonation.start', 'impersonation.end', 'impersonation.status']);
      }
      assert.ok(!profile.permissions.includes('payroll.read'));
      assert.ok(!profile.permissions.includes('records.read'));
    }
  }
  const centralDirector = profiles.find(profile => profile.id === 'dev-central-director');
  for (const permission of ['projects.manage', 'documents.manage', 'people.manage', 'registers.manage', 'hr.manage', 'checklists.manage', 'finance.read', 'finance.manage', 'audit.read']) {
    assert.ok(centralDirector.permissions.includes(permission), `central director walkthrough includes ${permission}`);
  }
  assert.ok(!centralDirector.permissions.includes('payroll.read'), 'central director cannot read payroll without that grant');
  const financeManager = profiles.find(profile => profile.id === 'dev-finance-manager');
  for (const permission of ['payroll.read', 'payroll.prepare', 'finance.read', 'finance.manage', 'journal.post']) {
    assert.ok(financeManager.permissions.includes(permission), `finance manager walkthrough includes ${permission}`);
  }
  const legalConsultant = profiles.find(profile => profile.id === 'dev-legal-consultant');
  assert.ok(legalConsultant);
  assert.deepEqual(legalConsultant.permissions, []);
});

test('synthetic authentication and profiles cannot be enabled by a hosted deployment environment', () => {
  assert.match(authSource, /import\.meta\.env\.DEV/);
  assert.doesNotMatch(authSource, /__XELRA_VERCEL_ENV__|VITE_PREVIEW_/);
  assert.doesNotMatch(dataSource, /__XELRA_VERCEL_ENV__|VITE_PREVIEW_/);
  assert.doesNotMatch(viteConfig, /VERCEL_ENV|__XELRA_VERCEL_ENV__/);
  assert.doesNotMatch(buildCheck, /previewBuild|VERCEL_ENV/);
  assert.doesNotMatch(browserConfig, /VERCEL_ENV|VITE_PREVIEW_/);
  assert.match(fileWorkerConfig, /APP_ORIGIN\s*=\s*"https:\/\/xelra-eight\.vercel\.app"/);
  assert.doesNotMatch(fileWorkerConfig, /ADDITIONAL_APP_ORIGINS|netlify/i);
});

test('the GitHub release pipeline does not publish a second frontend host', () => {
  assert.equal(existsSync(new URL('../.github/workflows/release.yml', import.meta.url)), false);
});
