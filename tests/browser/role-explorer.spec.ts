import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { referenceProfiles } from "../../apps/web/src/role-catalog";

test("IT Admin can explore every role without changing identity or contacting business services", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Development profile").selectOption("test-it");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.getByRole("button", { name: /^View as(?:…| Read-only access)$/ }).click();
  await page.getByRole("button", { name: "Explore sample roles" }).click();
  await expect(page).toHaveURL(/\/profiles$/);
  await expect(page.getByLabel("Preview profile")).toBeVisible();
  const actor = await page.locator(".rail-profile-name").textContent();
  const requests: string[] = [];
  page.on("request", request => {
    const url = new URL(request.url());
    const brandAsset = request.method() === 'GET' && url.origin === new URL(page.url()).origin && url.pathname === '/brand/dreniak-document.png';
    if (["fetch", "xhr"].includes(request.resourceType()) && !brandAsset) requests.push(request.url());
  });
  for (const profile of referenceProfiles) {
    await page.getByLabel("Preview profile").selectOption(profile.code);
    const sample = page.getByRole("region", { name: `Sample ${profile.name} workspace`, exact: true });
    await expect(sample).toBeVisible();
    await expect(sample).toContainText(profile.purpose);
    await sample.getByRole("button", { name: "Assignments", exact: true }).click();
    await expect(sample).toContainText(profile.sampleWorkspace.assignments[0].title);
    await sample.getByRole("checkbox").first().check();
    await expect(sample.getByRole("status").last()).toContainText("1 of");
    await sample.getByRole("button", { name: "Documents", exact: true }).click();
    await sample.getByRole("button", { name: "Read sample 1", exact: true }).click();
    await expect(page.getByRole("region", { name: "Sample document reader" })).toContainText("SAMPLE ONLY");
    await sample.getByRole("button", { name: "Permissions", exact: true }).click();
    await expect(sample).toContainText("Role permission reference");
  }
  await page.getByLabel("Preview profile").selectOption("central_director");
  await page.getByRole("button", { name: "Assignments", exact: true }).click();
  await expect(page.getByRole("checkbox").first()).not.toBeChecked();
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Reset sample" }).click();
  await expect(page.getByRole("checkbox").first()).not.toBeChecked();
  await page.getByRole("group", { name: "Sample workspace sections" }).getByRole("button", { name: "Documents", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download sample 1", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("dreniak-limited-sample-central_director-document-1.docx");
  expect(requests).toEqual([]);
  await expect(page.locator(".rail-profile-name")).toHaveText(actor || "");
  await expect(page.locator(".app")).toHaveAttribute("data-impersonating", "false");
  await page.getByRole("button", { name: "Exit preview", exact: true }).click();
  await expect(page.getByLabel("Preview profile")).toHaveValue("");
  await page.getByRole("button", { name: "Return to my workspace" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("sample role screen is accessible on a narrow viewport and restricted to IT Admin", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/");
  await page.getByLabel("Development profile").selectOption("test-it");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.getByLabel(/^Workspace controls:/).click();
  await page.getByRole("button", { name: /^View as(?:…| Read-only access)$/ }).click();
  await page.getByRole("button", { name: "Explore sample roles" }).click();
  await page.getByLabel("Preview profile").selectOption("central_director");
  for (const tab of ["Overview", "Assignments", "Documents", "Permissions"]) {
    await page.getByRole("group", { name: "Sample workspace sections" }).getByRole("button", { name: tab, exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.filter(violation => ["serious", "critical"].includes(violation.impact || ""))).toEqual([]);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Development profile").selectOption("test-auditor");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.locator("main")).toBeVisible();
  await page.evaluate(() => { history.pushState({}, "", "/profiles"); dispatchEvent(new PopStateEvent("popstate")); });
  await expect(page.getByText("Sample roles are restricted.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Preview profile")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^View as(?:…| Read-only access)$/ })).toHaveCount(0);
});
