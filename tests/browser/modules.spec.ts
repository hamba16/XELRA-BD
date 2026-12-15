import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function loginAs(page: import("@playwright/test").Page, profile = "test-director") {
  await page.goto("/");
  await page.getByLabel("Development profile").selectOption(profile);
  await page.getByRole("button", { name: "Log in" }).click();
}
const serious = async (page: import("@playwright/test").Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.filter(v => ["critical", "serious"].includes(v.impact || ""));

test("Asset Management is its own module: portfolio, condition filter and survey log", async ({ page }) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Asset Management", exact: true }).first().click();
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "asset");
  await expect(page.getByRole("heading", { level: 1, name: "Asset Management" })).toHaveCount(1);
  await expect(page.getByText("UGX 13.18bn")).toBeVisible();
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
  await page.getByRole('searchbox', { name: 'Search', exact: true }).fill('No matching synthetic asset');
  await expect(portfolio.getByRole('heading', { name: 'No assets match this view.' })).toBeVisible();
  await expect(portfolio).toContainText('Clear the search or choose another condition above.');
  await expect(portfolio.getByText('No assets in the portfolio yet.')).toHaveCount(0);
  expect(await serious(page)).toEqual([]);
});

test("Engineering home is a delivery board, distinct from Asset Management", async ({ page }) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Engineering", exact: true }).last().click();
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "engineering");
  await expect(page.getByRole("region", { name: "Engineering" })).toContainText("Projects on track");
  await expect(page.getByRole("region", { name: "Delivery board" })).toContainText("Kampala infrastructure survey");
  await expect(page.getByRole("region", { name: "Waiting on approval" })).toContainText("Roofing materials");
  await expect(page.locator(".amg-hero")).toHaveCount(0);
  expect(await serious(page)).toEqual([]);
});

test("the unified walkthrough carries sample records through the blueprint workspaces", async ({ page }) => {
  await loginAs(page, "test-showcase");
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Showcase Director/ })).toBeVisible();
  await expect(page.getByText(/Synthetic samples/)).toBeVisible();

  await page.locator(".rail nav").getByRole("button", { name: "Projects", exact: true }).click();
  await page.getByRole('group', { name: 'Projects', exact: true }).getByRole("button", { name: /P014/ }).click();
  const projectTabs = page.getByRole("navigation", { name: "Project sections" });
  await projectTabs.getByRole("button", { name: "Milestones" }).click();
  await expect(page.getByRole("region", { name: "Project details", exact: true }).getByText("Drainage options review", { exact: true })).toBeVisible();
  await projectTabs.getByRole("button", { name: "Activity" }).click();
  await expect(page.getByText("Survey control points checked.")).toBeVisible();

  await page.locator(".rail nav").getByRole("button", { name: "People", exact: true }).click();
  await expect(page.getByRole("region", { name: "Key figures" }).getByText("6", { exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "People", exact: true }).getByRole("button")).toHaveCount(6);
  await page.getByRole("group", { name: "People", exact: true }).getByRole("button", { name: /Sample Engineer/ }).click();
  await expect(page.getByRole("heading", { name: "Contracts", exact: true })).toBeVisible();

  await page.locator(".rail nav").getByRole("button", { name: "Helpdesk", exact: true }).click();
  await expect(page.getByText("Cannot open the site survey template")).toBeVisible();
  await page.locator(".rail nav").getByRole("button", { name: "People", exact: true }).click();
  const operations = page.getByRole("group", { name: "Records", exact: true });
  await operations.getByRole("button", { name: "Registers" }).click();
  await expect(page.getByText("Total station TS-04")).toBeVisible();
  await operations.getByRole("button", { name: "Checklists" }).click();
  await expect(page.getByText("Site quality walk").first()).toBeVisible();
  await page.locator(".rail nav").getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("link", { name: "Company controls", exact: true }).click();
  await page.getByRole("button", { name: "Open audit trail →", exact: true }).click();
  await expect(page.getByText(/Sample audit events only/)).toBeVisible();
  await expect(page.getByText(/No cryptographic chain check ran/)).toBeVisible();

  await page.locator(".rail nav").getByRole("button", { name: "Finance", exact: true }).click();
  const finance = page.getByRole("group", { name: "Finance workspace" });
  await finance.getByRole("button", { name: "Records" }).click();
  await expect(page.getByRole("button", { name: "Field transport · P014" })).toBeVisible();
  await finance.getByRole("button", { name: "Payroll" }).click();
  await expect(page.getByRole("region", { name: "Records" }).getByText("November 2026 · shadow preparation", { exact: true })).toBeVisible();
  await finance.getByRole("button", { name: "Journals" }).click();
  await expect(page.getByText("SAMPLE-JRN-001")).toBeVisible();

  await page.locator(".rail nav").getByRole("button", { name: /^Field reports/ }).click();
  await expect(page.getByText(/Synthetic site note: confirm drainage levels/)).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

test("IT walkthrough keeps health samples explicit and business finance hidden", async ({ page }) => {
  await loginAs(page, "test-it");
  const menu = page.locator(".rail nav");
  await expect(menu.getByRole("button", { name: "Administration", exact: true })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Finance", exact: true })).toHaveCount(0);
  await menu.getByRole("button", { name: "Administration", exact: true }).click();
  await expect(page.getByText(/Illustrative sample status only/)).toBeVisible();
  await expect(page.getByText(/No backup, scheduler or provider checks ran/)).toBeVisible();
  await expect(page.getByText(/Sample audit events only/)).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

test("auditor sample seat opens one assigned project and keeps its findings separate from project discussion", async ({ page }) => {
  await loginAs(page, "test-auditor");
  const menu = page.locator(".rail nav");
  await expect(menu.getByRole("button", { name: "Projects", exact: true })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Finance", exact: true })).toHaveCount(0);
  await expect(menu.getByRole("button", { name: "People", exact: true })).toHaveCount(0);
  await menu.getByRole("button", { name: "Projects", exact: true }).click();
  await page.getByRole("button", { name: /P014/ }).click();
  await expect(page.getByRole("heading", { name: "Auditor findings" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Records" }).getByText("Sample Auditor", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Project discussion" })).toHaveCount(0);
  await page.getByLabel("Title", { exact: true }).fill("Dated field observation required");
  await page.getByLabel("Finding detail", { exact: true }).fill("Add the capture date to the project sample note before review.");
  await page.getByRole("button", { name: "Submit for review", exact: true }).click();
  await expect(page.getByText("Dated field observation required", { exact: true })).toBeVisible();
  expect(await serious(page)).toEqual([]);
});

test("every staff member reaches the policy library; libraries stay scoped", async ({ page }) => {
  await loginAs(page, "test-staff");
  await page.getByRole("button", { name: "Documents", exact: true }).click();
  const libraries = page.getByRole("navigation", { name: "Document libraries" });
  await libraries.getByRole("button", { name: /Policy library/ }).click();
  await expect(page.locator(".table-wrap tbody tr")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "New document" })).toHaveCount(0);
  await expect(libraries.getByRole("button", { name: /Asset Management/ })).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await serious(page)).toEqual([]);
});

test("theme switch sits beside the profile and sync status lives in Field reports", async ({ page }) => {
  await loginAs(page);
  const menu = page.locator(".rail nav");
  await expect(page.locator(".rail-bottom").getByRole("button", { name: /Saved/ })).toHaveCount(0);
  await expect(menu.getByRole("button", { name: /mode$/ })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".top-actions").getByRole("button", { name: "Use light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator(".top-actions").getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await menu.getByRole("button", { name: /^Field reports/ }).click();
  const status = page.getByRole("region", { name: "Sync status" });
  await expect(status).toContainText("Everything is synced");
  await expect(status.getByRole("button", { name: "Sync now" })).toBeDisabled();
  expect(await serious(page)).toEqual([]);
});
test("staff see only the places they can use, named for them", async ({ page }) => {
  await loginAs(page, "test-staff");
  await expect(page.locator(".rail nav .nav-label")).toHaveText(["Home", "Requests", "Documents", "Field reports", "My records", "Pay and claims", "Work Orders", "Maintenance", "Procurement", "Helpdesk", "Settings"]);
  await expect(page.getByRole("radiogroup", { name: "Showing" })).toHaveCount(0);
  await expect(page.locator(".rail-profile small")).toHaveText("Engineering");
  await page.locator(".rail nav").getByRole("button", { name: "Pay and claims" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Pay and claims" })).toBeVisible();
  const tabs = page.getByRole("group", { name: "Finance workspace" });
  await expect(tabs.getByRole("button", { name: "Overview" })).toHaveCount(0);
  await expect(tabs.getByRole("button", { name: "Records" })).toHaveAttribute("aria-pressed", "true");
  expect(await serious(page)).toEqual([]);
});
test("the Central Director sees both divisions, with one panel per division", async ({ page }) => {
  await loginAs(page);
  // No separate "Showing" switch: the division pages in the side menu are the way to focus on one division.
  await expect(page.getByRole("radiogroup", { name: "Showing" })).toHaveCount(0);
  const panels = page.getByRole("region", { name: "Divisions at a glance" });
  await expect(panels.getByRole("button", { name: /^Engineering/ })).toBeVisible();
  await expect(panels.getByRole("button", { name: /^Asset Management/ })).toBeVisible();
  await panels.getByRole("button", { name: /^Asset Management/ }).click();
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "asset");
  await expect(page.locator(".rail nav").getByRole("button", { name: "Asset Management" })).toHaveAttribute("aria-current", "page");
  expect(await serious(page)).toEqual([]);
});
