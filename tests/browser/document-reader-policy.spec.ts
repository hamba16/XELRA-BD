import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

// Native PDF viewing needs Chromium's full headless browser, not headless shell.
// https://playwright.dev/docs/browsers#chromium-new-headless-mode
test.use({ channel: "chromium" });

test("production frame policy permits the private PDF reader and blocks remote frames", async ({ page, baseURL }) => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  const policy = config.headers[0].headers.find((header: { key: string }) => header.key === "Content-Security-Policy").value as string;
  const framePolicy = policy.split(";").map(value => value.trim()).filter(value => /^(frame-src|frame-ancestors|object-src) /.test(value)).join("; ");
  await page.route(`${baseURL}/`, async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "Content-Security-Policy": framePolicy } });
  });
  await page.goto("/");
  await page.getByLabel("Development profile").selectOption("test-director");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.locator(".rail nav").getByRole("button", { name: "Documents", exact: true }).click();
  await page.evaluate(async () => {
    const { LocalFileStore } = await import("/src/local-files.ts");
    const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> /Contents 4 0 R >>", "<< /Length 0 >>\nstream\n\nendstream"];
    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
    const xref = pdf.length;
    pdf += `xref\n0 5\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    await new LocalFileStore("test-director").put("sample-document-2", new File([pdf], "sample-reader.pdf", { type: "application/pdf" }));
    (window as unknown as { frameViolations: string[] }).frameViolations = [];
    document.addEventListener("securitypolicyviolation", event => {
      if (event.effectiveDirective === "frame-src") (window as unknown as { frameViolations: string[] }).frameViolations.push(event.blockedURI);
    });
  });
  await page.getByRole("button", { name: "Read document", exact: true }).first().click();
  const reader = page.locator(".reader-pdf");
  await expect(reader).toBeVisible();
  await expect(reader).toHaveAttribute("src", /^blob:.*#page=1&zoom=page-width$/);
  await expect.poll(() => page.frames().some(frame => frame.url().startsWith("blob:"))).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { frameViolations: string[] }).frameViolations)).toEqual([]);
  await page.evaluate(() => {
    const frame = document.createElement("iframe"); frame.src = "https://blocked.example.invalid/private-file"; document.body.append(frame);
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as { frameViolations: string[] }).frameViolations)).toContain("https://blocked.example.invalid");
});
