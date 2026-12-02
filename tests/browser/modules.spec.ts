import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function loginAs(page: import("@playwright/test").Page, profile = "test-director") {
  await page.goto("/");
  await page.getByRole("button", { name: "Authorised access only." }).click({ clickCount: 3 });
  await page.getByLabel("Development profile").selectOption(profile);
  await page.getByRole("button", { name: "Log in" }).click();
}
const serious = async (page: import("@playwright/test").Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.filter(v => ["critical", "serious"].includes(v.impact || ""));

test("Asset Management is its own module: portfolio, condition filter and survey log", async ({ page }) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Asset Management", exact: true }).first().click();
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "asset");
  await expect(page.getByRole("heading", { name: "7 assets under management" })).toBeVisible();
  await page.getByRole("group", { name: "Filter by condition" }).getByRole("button", { name: /^Critical/ }).click();
  const portfolio = page.getByRole("region", { name: "Portfolio register" });
  await expect(portfolio.locator(".amg-card")).toHaveCount(1);
  await portfolio.getByRole("button", { name: /Kiteezi footbridge/ }).click();
  const detail = page.getByRole("region", { name: "Asset details" });
  await detail.getByLabel("Condition found").selectOption("poor");
  await detail.getByLabel("Findings").fill("Temporary props installed; load restriction signed.");
  await detail.getByRole("button", { name: "Save survey", exact: true }).click();
  await page.getByRole("group", { name: "Filter by condition" }).getByRole("button", { name: /^Poor/ }).click();
  await expect(portfolio.getByRole("button", { name: /Kiteezi footbridge/ })).toContainText("Poor");
  await expect(page.getByRole("region", { name: "Asset details" }).getByText("Temporary props installed; load restriction signed.")).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

test("Engineering home is a delivery board, distinct from Asset Management", async ({ page }) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Engineering", exact: true }).last().click();
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "engineering");
  await expect(page.getByRole("region", { name: "Project delivery board" })).toContainText("Kampala infrastructure survey");
  await expect(page.locator(".amg-hero")).toHaveCount(0);
  expect(await serious(page)).toEqual([]);
});

test("every staff member reaches the policy library; libraries stay scoped", async ({ page }) => {
  await loginAs(page, "test-staff");
  await page.getByRole("button", { name: "Documents", exact: true }).click();
  const libraries = page.getByRole("navigation", { name: "Document libraries" });
  await libraries.getByRole("button", { name: /Policy library/ }).click();
  await expect(page.locator(".document-card")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "New document" })).toHaveCount(0);
  await expect(libraries.getByRole("button", { name: /Asset Management/ })).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await serious(page)).toEqual([]);
});

test("theme switch lives in Support and sync status lives in Field reports", async ({ page }) => {
  await loginAs(page);
  const menu = page.locator(".rail nav");
  await expect(page.locator(".rail-bottom").getByRole("button", { name: /Saved/ })).toHaveCount(0);
  await menu.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await menu.getByRole("button", { name: "Light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await menu.getByRole("button", { name: /^Field reports/ }).click();
  const status = page.getByRole("region", { name: "Sync status" });
  await expect(status).toContainText("Everything is synced");
  await expect(status.getByRole("button", { name: "Sync now" })).toBeDisabled();
  expect(await serious(page)).toEqual([]);
});
