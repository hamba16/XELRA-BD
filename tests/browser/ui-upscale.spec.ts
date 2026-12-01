import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const capture = process.env.XELRA_UI_CAPTURE;
const routes = ["inbox", "projects", "engineering", "assets", "people", "documents", "finance", "help", "capture", "settings", "admin", "missing-page", "__style"];

async function login(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Authorised access only." }).click({ clickCount: 3 });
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
}

for (const width of [360, 768, 1440]) {
  test(`all workspace screens reflow at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 960 });
    await page.goto("/");
    if (capture) await page.screenshot({ path: `docs/ui-upscale/${capture}/signin-${width}.png` });
    await login(page);
    for (const route of routes) {
      await navigate(page, route);
      if (capture) await page.screenshot({ path: `docs/ui-upscale/${capture}/${route}-${width}.png`, fullPage: true });
      if (capture !== "before") {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true);
        const result = await new AxeBuilder({ page }).disableRules(["color-contrast"]).analyze();
        expect(result.violations.filter(v => ["serious", "critical"].includes(v.impact || "")), route).toEqual([]);
      }
    }
    for (const [route, group, tabs] of [
      ["finance", "Finance workspace", ["Records", "Payroll", "Journals", "Reconciliation"]],
      ["help", "Operations workspace", ["Registers", "Checklists", "Audit"]],
    ] as const) {
      await navigate(page, route);
      for (const tab of tabs) {
        await page.getByRole("group", { name: group }).getByRole("button", { name: tab, exact: true }).click();
        await expect(page.locator('main').getByText(/^Loading/)).toHaveCount(0);
        if (capture) await page.screenshot({ path: `docs/ui-upscale/${capture}/${route}-${tab.toLowerCase()}-${width}.png`, fullPage: true });
        if (capture !== "before") expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}/${tab}`).toBe(true);
      }
    }
  });
}
