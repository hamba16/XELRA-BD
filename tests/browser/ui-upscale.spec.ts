import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const capture = process.env.XELRA_UI_CAPTURE;
const routes = ["inbox", "projects", "engineering", "assets", "people", "documents", "finance", "help", "capture", "settings", "missing-page", "__style"];

async function login(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.locator("main")).toBeVisible();
}
async function navigate(page: Page, route: string) {
  await page.evaluate(route => {
    history.pushState({}, "", `/${route}`);
    dispatchEvent(new PopStateEvent("popstate"));
  }, route);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  if (page.viewportSize()!.width > 900) {
    await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('.workspace')!.getBoundingClientRect().left - document.querySelector('.rail')!.getBoundingClientRect().right))).toBe(0);
  }
}

test("shell keeps content beside the rail and division navigation updates the workspace", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await login(page);
  await expect.poll(async () => page.evaluate(() => {
    const rail = document.querySelector('.rail')!.getBoundingClientRect();
    const work = document.querySelector('.workspace')!.getBoundingClientRect();
    return { rail: rail.right, work: work.left, css: getComputedStyle(document.querySelector('.workspace')!).marginLeft };
  })).toEqual({ rail: 248, work: 248, css: "0px" });
  const navigation = page.locator(".rail nav");
  await expect(navigation.getByRole("button", { name: /^Home/ })).toHaveAttribute("aria-current", "page");
  const engineering = navigation.getByRole("button", { name: "Engineering", exact: true });
  await engineering.click();
  await expect(engineering).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "engineering");
});

test("mobile navigation marks the current projects page", async ({ page }) => {
  await page.route("**/src/dev/profiles.ts*", route => route.fulfill({
    contentType: "application/javascript",
    body: `export function loadDevProfiles() { return ${JSON.stringify([{ id: "ui-client", name: "Sample Client", principal: "client", divisions: ["ENG"], permissions: ["projects.read"] }])}; }`,
  }));
  await page.setViewportSize({ width: 360, height: 800 });
  await login(page);
  await navigate(page, "projects");
  await expect(page.locator(".mobile-nav").getByRole("button", { name: "Projects" })).toHaveAttribute("aria-current", "page");
});

test("dashboard division counts match the authorised project snapshot", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("region", { name: "Divisions at a glance" }).locator(".division-panel")).toHaveCount(2);
  await navigate(page, "projects");
  const live = Number(await page.locator(".figure-tile").filter({ hasText: "Live projects" }).locator("strong").innerText());
  await expect(page.getByRole("group", { name: "Projects" }).getByRole("button")).toHaveCount(live);
});

test("dashboard division summary reports an empty project snapshot", async ({ page }) => {
  await page.route("**/src/dev/profiles.ts*", route => route.fulfill({
    contentType: "application/javascript",
    body: `export function loadDevProfiles() { return ${JSON.stringify([{ id: "ui-empty", name: "Sample Empty", principal: "staff", divisions: ["ENG", "AMG"], permissions: ["view.combined"] }])}; }`,
  }));
  await login(page);
  const divisions = page.getByRole("region", { name: "Divisions at a glance" });
  await expect(divisions.getByText("No live projects")).toHaveCount(2);
  await expect(divisions.locator(".division-spend")).toHaveCount(0);
});

test("finance overview separates loading from a genuinely empty record set", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const source = await (await fetch("/src/main.tsx")).text();
    const reactPath = source.match(/from\s+["']([^"']*\/react\.js[^"']*)["']/)?.[1];
    const domPath = source.match(/from\s+["']([^"']*\/react-dom_client\.js[^"']*)["']/)?.[1];
    if (!reactPath || !domPath) throw Error("Vite React entry points were not found.");
    const reactModule = await import(reactPath), domModule = await import(domPath);
    const React = reactModule.default || reactModule, { createRoot } = domModule.default || domModule;
    const { default: FinanceWorkspace } = await import("/src/FinanceWorkspace.tsx");
    const host = document.createElement("main");
    host.id = "finance-state-test";
    document.body.append(host);
    document.querySelector<HTMLElement>("#root")!.hidden = true;
    const data = { profile: { id: "finance-empty", name: "Empty Finance", principal: "staff", permissions: ["finance.read"], divisions: [] }, requests: [], projects: [], documents: [], people: [], records: [] };
    const backend = { rpc: async (name: string) => {
      await new Promise(resolve => setTimeout(resolve, 300));
      return name === "financial_page" ? [] : { periods: [], lines: [], payslips: [] };
    } };
    createRoot(host).render(React.createElement(FinanceWorkspace, { backend, data, chartStyle: "columns" }));
  });
  const host = page.locator("#finance-state-test");
  await expect(host.getByText("Loading records…").first()).toBeVisible();
  await expect(host.getByText("Visible record value")).toHaveCount(0);
  await expect(host.getByText("No financial records are available to plot for this view.")).toBeVisible();
  await expect(host.locator(".finance-chart")).toHaveCount(0);
  await expect(host.getByText(/workflow records \(none yet\)/)).toBeVisible();
});

test("empty authorised snapshot renders each route without browser errors", async ({ page }) => {
  const browserErrors: string[] = [];
  page.on("pageerror", error => browserErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  await page.route("**/src/dev/profiles.ts*", route => route.fulfill({
    contentType: "application/javascript",
    body: `export function loadDevProfiles() { return ${JSON.stringify([{ id: "ui-empty-routes", name: "Sample Empty", principal: "staff", divisions: [], permissions: [] }])}; }`,
  }));
  await page.setViewportSize({ width: 360, height: 800 });
  await login(page);
  for (const route of [...routes, "admin"]) {
    await navigate(page, route);
    await expect(page.getByRole("heading", { level: 1 }), route).toHaveCount(1);
    await expect(page.locator("#main [role=alert]")).toHaveCount(0);
    const overflow = await page.evaluate(() => [...document.querySelectorAll("main *")].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== "absolute").slice(0,8).map(e => `${e.tagName}.${e.className}`));
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}: ${overflow.join(", ")}`).toBe(true);
  }
  await expect(page.getByRole("heading", { name: "Administration is restricted." })).toBeVisible();
  expect(browserErrors).toEqual([]);
});

test("shared states distinguish loading, failure, empty and saved; forms retain failed input", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const source = await (await fetch('/src/main.tsx')).text();
    const reactPath = source.match(/from\s+["']([^"']*\/react\.js[^"']*)["']/)?.[1];
    const domPath = source.match(/from\s+["']([^"']*\/react-dom_client\.js[^"']*)["']/)?.[1];
    if (!reactPath || !domPath) throw Error('Vite React entry points were not found.');
    const reactModule = await import(reactPath), domModule = await import(domPath);
    const React = reactModule.default || reactModule, { createRoot } = domModule.default || domModule;
    const { RpcForm, Records, LoadState } = await import('/src/workflow-ui.tsx');
    const { EmptyState } = await import('/src/design/EmptyState.tsx');
    const host = document.createElement('main'); host.id = 'ui-state-test'; host.className = 'app-canvas'; document.body.append(host);
    document.querySelector<HTMLElement>('#root')!.hidden = true;
    let fail = true;
    const backend = { rpc: async () => {
      host.dataset.calls = String(Number(host.dataset.calls || 0) + 1);
      await new Promise(resolve => setTimeout(resolve, 300));
      if (fail) { fail = false; throw Error('Connection lost. Your draft is kept. Try again.'); }
    } };
    function Harness() {
      const [state, setState] = React.useState({ loading: true, error: '' });
      return React.createElement('div', { className: 'workflow-stack' },
        React.createElement('h1', {}, 'Shared states'),
        React.createElement('button', { onClick: () => setState({ loading: false, error: 'Records could not be loaded.' }) }, 'Fail record load'),
        React.createElement(LoadState, { ...state, reload: () => setState({ loading: false, error: '' }) }),
        React.createElement(Records, { state, rows: [], columns: [['title', 'Title']] }),
        React.createElement(EmptyState, { title: 'Filtered results', body: 'No matching records.', action: { label: 'Clear filters', onClick: () => { host.dataset.action = 'cleared'; } } }),
        React.createElement(RpcForm, { backend, profile: { id: 'ui-fixture' }, name: 'save_fixture', title: 'Test form', fields: [{ name: 'title', label: 'Record title', required: true }], onSaved: () => { host.dataset.saved = 'true'; } }),
      );
    }
    createRoot(host).render(React.createElement(Harness));
  });
  const host = page.locator('#ui-state-test');
  await expect(host.getByText('Loading records…')).toBeVisible();
  await expect(host.getByText('No records in this view.')).toHaveCount(0);
  await host.getByRole('button', { name: 'Fail record load' }).click();
  await expect(host.getByRole('alert')).toHaveText('Records could not be loaded.');
  await expect(host.getByText('No records in this view.')).toHaveCount(0);
  await host.getByRole('button', { name: 'Try again' }).click();
  await expect(host.getByText('No records in this view.')).toBeVisible();
  await expect(host.getByRole('button', { name: 'Open inbox' })).toHaveCount(0);
  await host.getByRole('button', { name: 'Clear filters' }).click();
  await expect(host).toHaveAttribute('data-action', 'cleared');
  const save = host.getByRole('button', { name: 'Save changes' });
  await save.click();
  await expect(host.locator('[aria-invalid="true"]')).toHaveCount(1);
  await expect(host.locator('.field-error')).toBeVisible();
  const field = host.getByLabel('Record title', { exact: true });
  await field.fill('A retained draft');
  await save.click();
  await expect(host.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(host.getByRole('alert')).toContainText('Your draft is kept');
  await expect(field).toHaveValue('A retained draft');
  await save.click();
  await expect(host.getByText('Changes saved.', { exact: true })).toBeVisible();
  await expect(host).toHaveAttribute('data-calls', '2');
  await expect(field).toHaveValue('');
  expect(await page.evaluate(() => sessionStorage.getItem('xelra-form:ui-fixture:save_fixture:'))).toBeNull();
  await field.fill('Next draft');
  await expect(host.getByText('Draft saved in this tab')).toBeVisible();
});

test("dark workspace pages and nested workflows retain contrast and mobile reflow", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 360, height: 960 });
  await login(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const route of routes.filter(route => route !== '__style')) {
    await navigate(page, route);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact || '')), route).toEqual([]);
    const overflow = await page.evaluate(() => [...document.querySelectorAll("main *")].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== "absolute").slice(0,8).map(e => `${e.tagName}.${e.className}`));
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}: ${overflow.join(", ")}`).toBe(true);
    if (capture) await page.screenshot({ path: `.validation/ui/${capture}/${route}-dark-360.png`, fullPage: true, animations: 'disabled' });
  }
  await navigate(page, 'projects');
  await page.getByText('Manage project', { exact: true }).click();
  await expect(page.getByRole('form', { name: 'Project administration' })).toBeVisible();
  await page.getByLabel('Title', { exact: true }).first().fill('Kept project edit');
  await page.getByText('Manage project', { exact: true }).click();
  await page.getByText('Manage project', { exact: true }).click();
  await expect(page.getByLabel('Title', { exact: true }).first()).toHaveValue('Kept project edit');
  await page.getByRole('tab', { name: /^Milestones/ }).click();
  await page.getByRole('tab', { name: /^Activity/ }).click();
  await navigate(page, 'people');
  await page.getByRole('group', { name: 'People' }).getByRole('button').first().click();
  await page.getByText('Manage employment and leave', { exact: true }).click();
  await expect(page.getByRole('form', { name: 'Add effective-dated contract' })).toBeVisible();
  await navigate(page, 'people');
  await page.getByRole('button', { name: 'Registers', exact: true }).click();
  const register = page.getByLabel('Register', { exact: true });
  const values = await register.locator('option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  for (const value of values) {
    await register.selectOption(value);
    await expect(page.getByRole('form', { name: `Add ${value} record` })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), value).toBe(true);
  }
});

for (const principal of ['it_admin', 'client', 'contractor', 'auditor'] as const) {
  test(`${principal} home uses the shared system with its existing role boundaries`, async ({ page }) => {
    // Replace only the development profile module in this browser. No provider or auth request.
    await page.route('**/src/dev/profiles.ts*', route => route.fulfill({
      contentType: 'application/javascript',
      body: `export function loadDevProfiles() { return ${JSON.stringify([{ id: `ui-${principal}`, name: `Sample ${principal}`, principal, divisions: ['ENG'], permissions: principal === 'it_admin' ? ['ops.read'] : ['projects.read', 'documents.read'] }])}; }`,
    }));
    await page.setViewportSize({ width: 360, height: 960 });
    await login(page);
    await expect(page.locator('main').getByText(/^Loading|^Checking/)).toHaveCount(0);
    await expect(page.locator('main h1').first()).toHaveText(principal === 'it_admin' ? 'Administration' : 'Projects');
    await expect(page.getByRole('button', { name: 'Create project', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''))).toEqual([]);
    if (capture) await page.screenshot({ path: `.validation/ui/${capture}/${principal}-360.png`, fullPage: true, animations: 'disabled' });
  });
}

for (const width of [360, 768, 1440]) {
  test(`all workspace screens reflow at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 960 });
    await page.goto("/");
    if (capture) await page.screenshot({ path: `.validation/ui/${capture}/signin-${width}.png`, animations: 'disabled' });
    await login(page);
    for (const route of routes) {
      await navigate(page, route);
      if (capture) await page.screenshot({ path: `.validation/ui/${capture}/${route}-${width}.png`, fullPage: true, animations: 'disabled' });
      if (capture !== "before") {
        const overflow = await page.evaluate(() => [...document.querySelectorAll("main *")].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== "absolute").slice(0,8).map(e => `${e.tagName}.${e.className}`));
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}: ${overflow.join(", ")}`).toBe(true);
        const result = await new AxeBuilder({ page }).analyze();
        expect(result.violations.filter(v => ["serious", "critical"].includes(v.impact || "")), route).toEqual([]);
      }
    }
    for (const [route, group, tabs] of [
      ["finance", "Finance workspace", ["Records", "Payroll", "Journals", "Reconciliation"]],
      ["people", "Records", ["Registers", "Checklists"]],
    ] as const) {
      await navigate(page, route);
      for (const tab of tabs) {
        await page.getByRole(route === "finance" ? "tablist" : "group", { name: group }).getByRole(route === "finance" ? "tab" : "button", { name: tab, exact: true }).click();
        await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
        if (capture) await page.screenshot({ path: `.validation/ui/${capture}/${route}-${tab.toLowerCase()}-${width}.png`, fullPage: true, animations: 'disabled' });
        if (capture !== "before") expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}/${tab}`).toBe(true);
      }
    }
  });
}
