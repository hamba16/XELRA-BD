import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";

for (const width of [320, 360, 768, 1280, 1440, 1920]) for (const theme of ["light", "dark"] as const) {
  test(`Crossing families at ${width} ${theme}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.getByLabel("Development profile").selectOption("test-director");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.locator("main")).toBeVisible();
    await page.evaluate(({theme,width}) => { document.documentElement.dataset.theme = theme; if (width === 320) document.documentElement.style.fontSize = "200%"; }, {theme,width});
    for (const [route, family] of [["inbox","overview"],["requests","collection"],["capture","workflow"],["documents","collection"],["settings","workflow"]]) {
      await page.evaluate(route => { history.pushState({}, "", `/${route}`); dispatchEvent(new PopStateEvent("popstate")); }, route);
      await expect(page.locator(`main > [data-family="${family}"]`)).toBeVisible();
      await expect(page.locator("main").getByText(/^Loading/)).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const scan = await new AxeBuilder({ page }).analyze();
      expect(scan.violations.filter(v => ["serious","critical"].includes(v.impact || ""))).toEqual([]);
      if (route === "requests") {
        await page.locator(".request-title").first().click();
        await expect(page.locator('[data-family="detail"]')).toBeVisible();
        const detailScan = await new AxeBuilder({ page }).analyze();
        expect(detailScan.violations.filter(v => ["serious", "critical"].includes(v.impact || ""))).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        await page.getByRole("button", { name: "Close details", exact: true }).click();
      }
      if (route === "documents") {
        await page.evaluate(async () => {
          // Synthetic local bytes exercise the same owner-scoped reader boundary.
          const { LocalFileStore } = await import("/src/local-files.ts");
          await new LocalFileStore("test-director").put("sample-document-2", new File(["item,value\nreader,1"], "reader.csv", { type: "text/csv" }));
        });
        const trigger = page.getByRole("button", { name: "Read document", exact: true }).first();
        await trigger.click();
        await expect(page.locator('[data-family="reader"]')).toBeVisible();
        await expect(page.getByRole("heading", { name: "Open this file in its own application" })).toBeVisible();
        await page.getByRole('button', { name: 'Details and comments', exact: true }).click();
        await expect(page.getByRole("dialog").getByLabel("Your typed name")).toBeVisible();
        const readerScan = await new AxeBuilder({ page }).analyze();
        expect(readerScan.violations.filter(v => ["serious", "critical"].includes(v.impact || ""))).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        await page.keyboard.press("Escape");
        await expect(trigger).toBeFocused();
      }
      if ([360,768,1440].includes(width) && (route === "inbox" || route === "settings")) {
        mkdirSync("docs/design/evidence", { recursive: true });
        await page.screenshot({ path: `docs/design/evidence/${route}-${width}-${theme}.jpg`, type: "jpeg", quality: 65 });
      }
    }
    if (width === 360) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }, { name: "prefers-reduced-motion", value: "reduce" }] });
      await expect(page.locator(".topbar")).toHaveCSS("backdrop-filter", "none");
      await cdp.detach();
    }
    await page.keyboard.press("Control+k");
    await expect(page.getByLabel("Find a page or action")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(".cmdk")).not.toBeVisible();
    if (width < 768) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(page.getByRole("dialog", { name: "Workspace navigation" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Open navigation" })).toBeFocused();
    }
  });
}


test("operations routes expose authorised workflows and preserve access boundaries", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Development profile").selectOption("test-director");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.locator("main")).toBeVisible();
  for (const [route, title] of [["work-orders", "Project work and quality checks"], ["maintenance", "Asset maintenance tasks"], ["procurement", "Purchasing workspace"], ["inventory", "Equipment and custody register"]]) {
    await page.evaluate(route => { history.pushState({}, "", `/${route}`); dispatchEvent(new PopStateEvent("popstate")); }, route);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open document hub and templates" })).toBeVisible();
    await expect(page.getByText("This page could not be found.", { exact: true })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Development profile").selectOption("test-it");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.locator("main")).toBeVisible();
  await page.evaluate(() => { history.pushState({}, "", "/inventory"); dispatchEvent(new PopStateEvent("popstate")); });
  await expect(page.getByText("This operation is restricted.", { exact: true })).toBeVisible();
  await page.evaluate(() => { history.pushState({}, "", "/settings?planned=maintenance"); dispatchEvent(new PopStateEvent("popstate")); });
  await expect(page.getByRole("heading", { name: "Profile", exact: true })).toBeVisible();
});
