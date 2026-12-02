import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function loginAs(
  page: import("@playwright/test").Page,
  profile = "test-director",
) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Authorised access only." })
    .click({ clickCount: 3 });
  await page.getByLabel("Development profile").selectOption(profile);
  await page.getByRole("button", { name: "Log in" }).click();
}
test("development login selects separate synthetic profiles without live auth", async ({
  page,
}) => {
  const supabaseRequests: string[] = [];
  page.on("request", (request) => {
    if (/\.(supabase\.co|auth0\.com)/.test(request.url()))
      supabaseRequests.push(request.url());
  });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Continue with Auth0" }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  const secretButton = page.getByRole("button", {
    name: "Authorised access only.",
  });
  await secretButton.click();
  await expect(page.getByLabel("Development profile")).toHaveCount(0);
  await page.reload();
  await secretButton.click({ clickCount: 2 });
  await expect(page.getByLabel("Development profile")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Authorised access only." }).click({
    clickCount: 3,
  });
  await expect(
    page.getByText(
      "Development-only profile switcher. It uses synthetic local data and does not authenticate with Supabase or access real records.",
    ),
  ).toBeVisible();
  const chooser = page.getByLabel("Development profile");
  await expect(chooser).toHaveAccessibleName("Development profile");
  const axe = await new AxeBuilder({ page }).analyze();
  expect(
    axe.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Continue with Auth0" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Email address")).toHaveCount(0);
  await expect(chooser).toHaveValue("test-director");
  await chooser.focus();
  await chooser.press("ArrowDown");
  await expect(chooser).toHaveValue("test-staff");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator(".rail-bottom strong")).toHaveText("Sample Staff");
  expect(supabaseRequests).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Projects", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("button", { name: "Return to sign in" })).toBeVisible();
  await page.getByRole("button", { name: "Return to sign in" }).click();
  await expect(
    page.getByRole("button", { name: "Continue with Auth0" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Authorised access only." })
    .click({ clickCount: 3 });
  await page.getByLabel("Development profile").selectOption("test-director");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator(".rail-bottom strong")).toHaveText(
    "Sample Director",
  );
  await expect(
    page.getByRole("button", { name: "Projects", exact: true }),
  ).toBeVisible();
});
for (const activation of ["click", "Enter", "Space", "tap"] as const) {
  test(`preview profile trigger accepts three separate ${activation} activations`, async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: activation === "tap" });
    const page = await context.newPage();
    try {
      await page.clock.install();
      await page.goto("/");
      const pausedAt = await page.evaluate(() => Date.now() + 1000);
      await page.clock.pauseAt(pausedAt);
      const trigger = page.getByRole("button", { name: "Authorised access only." });
      const chooser = page.getByLabel("Development profile");
      const activate = () => activation === "click"
        ? trigger.click()
        : activation === "tap"
          ? trigger.tap()
          : trigger.press(activation);
      await activate();
      await page.clock.fastForward(2100);
      await activate();
      await page.clock.fastForward(600);
      await activate();
      await expect(chooser).toHaveCount(0);
      await page.clock.fastForward(600);
      await activate();
      await expect(chooser).toHaveValue("test-director");
      await page.getByRole("button", { name: "Return to sign in" }).click();
      await activate();
      await expect(chooser).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
}
test("button labels stay legible in disabled, dark, and enlarged-text states", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Authorised access only." })
    .click({ clickCount: 3 });
  const login = page.getByRole("button", { name: "Log in" });
  await login.evaluate((button) => button.setAttribute("disabled", ""));
  await expect(login).toBeDisabled();

  const disabledLabelContrast = async () =>
    login.evaluate((button) => {
      const style = getComputedStyle(button);
      const channels = (color: string) =>
        color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const luminance = (color: string) =>
        channels(color)
          .map((channel) => {
            const value = channel / 255;
            return value <= 0.04045
              ? value / 12.92
              : ((value + 0.055) / 1.055) ** 2.4;
          })
          .reduce(
            (total, value, index) =>
              total + value * [0.2126, 0.7152, 0.0722][index],
            0,
          );
      const foreground = luminance(style.color);
      const background = luminance(style.backgroundColor);
      return (
        (Math.max(foreground, background) + 0.05) /
        (Math.min(foreground, background) + 0.05)
      );
    });

  await expect(login).toHaveCSS("opacity", "1");
  expect(await disabledLabelContrast()).toBeGreaterThanOrEqual(4.5);
  await page.locator("body").evaluate((element) =>
    element.setAttribute("data-theme", "dark"),
  );
  await expect.poll(disabledLabelContrast).toBeGreaterThanOrEqual(4.5);

  await page.getByLabel("Development profile").selectOption("test-director");
  await login.evaluate((button) => button.removeAttribute("disabled"));
  await login.click();
  await expect(
    page.getByRole("heading", { name: /^Good (morning|afternoon|evening), Sample$/ }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const expectButtonLabelsToFit = async () => {
    const overflowingLabels = await page
      .locator("button:visible")
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => !button.closest(".rail, .mobile-nav"))
          .filter((button) => {
            const text = document.createRange();
            text.selectNodeContents(button);
            const bounds = button.getBoundingClientRect();
            return [...text.getClientRects()].some(
              (line) =>
                line.left < bounds.left - 1 ||
                line.right > bounds.right + 1 ||
                line.top < bounds.top - 1 ||
                line.bottom > bounds.bottom + 1,
            );
          })
          .map(
            (button) =>
              button.textContent?.trim() || button.getAttribute("aria-label"),
          ),
      );
    expect(overflowingLabels).toEqual([]);
  };
  await expectButtonLabelsToFit();
  for (const destination of [
    "Projects",
    "People",
    "Documents",
    "Finance",
    "Settings",
    "Field reports",
    "Helpdesk",
    "Inbox",
  ]) {
    await page.getByRole("button", { name: "Find", exact: true }).click();
    await page.getByLabel("Find a page or action").fill(destination);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: `${destination} Go to`, exact: true })
      .click();
    await expectButtonLabelsToFit();
  }
});
test("blueprint sidebar keeps its revision outline quiet until hover", async ({
  page,
}) => {
  await loginAs(page);
  // The 2 December redesign replaced the drafting grid with a floating glass rail.
  await expect(page.locator(".rail-drafting")).toBeHidden();
  const railMaterial = await page.locator(".rail").evaluate((element) => {
    const style = getComputedStyle(element);
    return { position: style.position, backdropFilter: style.backdropFilter, left: element.getBoundingClientRect().left };
  });
  expect(railMaterial.position).toBe("fixed");
  expect(railMaterial.backdropFilter).toContain("blur(");
  expect(railMaterial.left).toBeGreaterThan(0);
  await expect(page.locator(".rail nav .nav-group-label").first()).toHaveText("Work");
  await expect(page.locator(".rail-profile .profile-icon")).toBeVisible();
  await expect(page.locator(".rail-profile small")).toHaveText("Staff");
  const account = page.locator(".rail-account-actions");
  const dividerWidth = await account
    .locator(".rail-account-divider")
    .evaluate((element) => element.getBoundingClientRect().width);
  const accountWidth = await account.evaluate(
    (element) => element.getBoundingClientRect().width,
  );
  expect(dividerWidth).toBeLessThan(accountWidth);
  const profileFontSizes = await page
    .locator(".rail-profile strong, .rail-profile small")
    .evaluateAll((elements) =>
      elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)),
    );
  const signOutFontSize = Number.parseFloat(
    await page.locator(".rail-account-actions button").evaluate((element) =>
      getComputedStyle(element).fontSize,
    ),
  );
  expect(profileFontSizes[1]).toBeLessThan(profileFontSizes[0]);
  expect(profileFontSizes[1]).toBeGreaterThanOrEqual(12);
  expect(signOutFontSize).toBeGreaterThanOrEqual(12);
  const rail = page.locator(".rail");
  const expandedWidth = await rail.evaluate(
    (element) => element.getBoundingClientRect().width,
  );
  const toggle = page.getByRole("button", { name: "Collapse sidebar" });
  await toggle.click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect.poll(() =>
    rail.evaluate((element) => element.getBoundingClientRect().width),
  ).toBe(76);
  await expect(
    page.locator(".rail nav").getByRole("button", { name: "Projects" }),
  ).toHaveAttribute("title", "Projects");
  await expect(page.locator(".rail-account-actions button")).toHaveAccessibleName(
    "Sign out",
  );
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect.poll(() =>
    rail.evaluate((element) => element.getBoundingClientRect().width),
  ).toBe(expandedWidth);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(rail).toBeHidden();
  await expect(page.locator(".workspace")).toHaveCSS("margin-left", "0px");
  await expect.poll(() =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
});
test("dashboard presents the supplied building image subtly and shortcuts open existing workflows", async ({
  page,
}) => {
  await loginAs(page);
  // The header is gone on desktop: search lives at the top of the side menu.
  await expect(page.locator(".topbar")).toBeHidden();
  const commandButton = page.getByRole("button", { name: /^Search/ });
  const commandMaterial = await commandButton.evaluate((button) => {
    const style = getComputedStyle(button);
    return {
      radius: style.borderRadius,
      backdropFilter: style.backdropFilter,
      highlight: style.backgroundImage,
    };
  });
  expect(commandMaterial.radius).toBe("12px");
  // The search field sits inside the glass side menu; the menu carries the blur so glass is never stacked.
  expect(commandMaterial.backdropFilter).toBe("none");
  expect(
    await page.locator(".rail").evaluate((element) => getComputedStyle(element).backdropFilter),
  ).toContain("blur(");
  const quickActionMaterial = await page
    .locator(".quick-action")
    .first()
    .evaluate((button) => {
      const style = getComputedStyle(button);
      return { radius: style.borderRadius, backdropFilter: style.backdropFilter };
    });
  expect(quickActionMaterial.radius).toBe("18px");
  expect(quickActionMaterial.backdropFilter).toContain("blur(");
  expect(
    await page
      .locator(".rail nav button")
      .first()
      .evaluate((button) => getComputedStyle(button).backdropFilter),
  ).toBe("none");
  expect(
    await page
      .locator(".request-title")
      .first()
      .evaluate((button) => getComputedStyle(button).backdropFilter),
  ).toBe("none");
  // Division views are chosen in the side menu; the Central Director starts in Both.
  const rail = page.locator(".rail nav");
  await expect(rail.getByRole("button", { name: /^My view/ })).toHaveAttribute("aria-pressed", "true");
  await expect(rail.getByRole("button", { name: /^Engineering/ })).toHaveAttribute("aria-pressed", "false");
  const restingStyle = await commandButton.evaluate((button) => {
    const style = getComputedStyle(button);
    return {
      background: style.backgroundColor,
      borderStyle: style.borderStyle,
      borderWidth: style.borderWidth,
    };
  });
  expect(restingStyle.background).not.toBe("rgba(0, 0, 0, 0)");
  expect(restingStyle.borderStyle).toBe("solid");
  expect(restingStyle.borderWidth).not.toBe("0px");
  await commandButton.hover();
  await page.waitForTimeout(150);
  const hoverStyle = await commandButton.evaluate((button) => {
    const style = getComputedStyle(button);
    return { background: style.backgroundColor, transform: style.transform };
  });
  expect(hoverStyle.background).not.toBe(restingStyle.background);
  expect(hoverStyle.transform).not.toBe("none");
  await page.locator(".rail nav").getByRole("button", { name: "Dark mode" }).focus();
  await page.keyboard.press("Tab");
  const keyboardFocusIsVisible = await page.evaluate(() => {
    const active = document.activeElement;
    return (
      active instanceof HTMLElement &&
      active.matches(":focus-visible") &&
      getComputedStyle(active).outlineWidth !== "0px"
    );
  });
  expect(keyboardFocusIsVisible).toBe(true);
  const dashboardBackground = page.locator(".dashboard-background");
  const heroImage = page.locator(".dashboard-background-image");
  await expect(dashboardBackground).toHaveAttribute("aria-hidden", "true");
  await expect(heroImage).toHaveAttribute("alt", "");
  const imagePresentation = await heroImage.evaluate((image) => {
    const element = image as HTMLImageElement;
    const imageRect = element.getBoundingClientRect();
    const backgroundRect = element.parentElement!.getBoundingClientRect();
    return {
      loaded: element.complete && element.naturalWidth > 0,
      opacity: Number(getComputedStyle(element).opacity),
      scaledUp: imageRect.width > backgroundRect.width,
    };
  });
  expect(imagePresentation.loaded).toBe(true);
  expect(imagePresentation.opacity).toBeGreaterThan(0);
  expect(imagePresentation.opacity).toBeLessThan(0.4);
  expect(imagePresentation.scaledUp).toBe(true);
  const backgroundBounds = await dashboardBackground.boundingBox();
  const mainBounds = await page.locator("main.dashboard-page").boundingBox();
  expect(backgroundBounds).not.toBeNull();
  expect(mainBounds).not.toBeNull();
  expect(Math.abs(backgroundBounds!.width - mainBounds!.width)).toBeLessThan(1);
  expect(Math.abs(backgroundBounds!.height - mainBounds!.height)).toBeLessThan(1);
  const fade = await page.locator("main.dashboard-page").evaluate((element) =>
    getComputedStyle(element, "::before").backgroundImage,
  );
  expect(fade).toContain("linear-gradient");
  await page.getByRole("button", { name: /New field report/ }).click();
  await expect(
    page.getByRole("heading", { name: "New site note" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Inbox/ }).click();
  await page.getByRole("button", { name: /Request leave/ }).click();
  await expect(page.getByLabel("Title", { exact: true })).toBeVisible();
  const primaryMaterial = await page
    .getByRole("button", { name: "Submit", exact: true })
    .evaluate((button) => {
      const style = getComputedStyle(button);
      return { radius: style.borderRadius, highlight: style.backgroundImage };
    });
  // Redesign: primary actions are a glossy division-coloured fill with 12px corners.
  expect(primaryMaterial.radius).toBe("12px");
  expect(primaryMaterial.highlight).toContain("linear-gradient");
});
test("branded walkthrough: requests, drafts, division lens and offline persistence", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await loginAs(page);
  await expect(
    page.getByRole("heading", { name: /^Good (morning|afternoon|evening), Sample$/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("Decision recorded.")).toBeVisible();
  await page
    .getByRole("button", { name: /Request leave/ })
    .click();
  await page.getByLabel("Title", { exact: true }).fill("December leave");
  await page.getByLabel("First day").fill("2026-12-14");
  await page.getByLabel("Last day").fill("2026-12-16");
  await page
    .getByLabel("Details", { exact: true })
    .fill("Cover arranged with the project lead.");
  await page.getByRole("button", { name: "Close draft" }).click();
  await page
    .getByRole("button", { name: /Request leave/ })
    .click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "December leave",
  );
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("December leave", { exact: true })).toBeVisible();
  const divisions = page.locator(".rail nav");
  await divisions.getByRole("button", { name: /^Asset Management/ }).click();
  await expect(page.locator(".app-canvas")).toHaveAttribute("data-section", "asset");
  await page.getByRole("button", { name: /^Inbox/ }).first().click();
  await expect(divisions.getByRole("button", { name: /^Asset Management/ })).toContainText("Viewing");
  await expect(page.getByText("December leave", { exact: true })).toHaveCount(
    0,
  );
  await divisions.getByRole("button", { name: /^My view/ }).click();
  await expect(page.getByText("December leave", { exact: true })).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Find a page or action").fill("Projects");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Projects Go to" })
    .click();
  await expect(page.getByRole("heading", { name: "Kampala infrastructure survey", exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Field reports", exact: true })
    .click();
  await context.setOffline(true);
  await page
    .getByLabel("What happened on site?")
    .fill("Site note while disconnected");
  await page.getByRole("button", { name: "Save on this device" }).click();
  await expect(
    page.getByRole("button", { name: /1 on this phone/ }),
  ).toBeVisible();
  await context.setOffline(false);
  await expect(
    page.getByRole("button", { name: "✓ Saved", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Inbox", exact: true })
    .first()
    .click();
  await page.screenshot({
    path: ".validation/workspace-desktop.png",
    fullPage: true,
  });
  const axe = await new AxeBuilder({ page }).analyze();
  expect(
    axe.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});
test("mobile and dark themes fit narrow viewports", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await loginAs(page);
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(
    page.getByRole("heading", { name: /^Good (morning|afternoon|evening), Sample$/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(
    axe.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.screenshot({
    path: ".validation/workspace-mobile-dark.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 720 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("shared workspace design preserves readable metadata, mobile focus and form reflow", async ({ page }) => {
  await loginAs(page);
  const navigate = async (name: string) => {
    await page.getByRole("button", { name: /^Search|^Find$/ }).click();
    await page.getByLabel("Find a page or action").fill(name);
    await page.getByRole("dialog").getByRole("button", { name: `${name} Go to`, exact: true }).click();
  };
  for (const theme of ["light", "dark"]) {
    await page.locator("body").evaluate((body, value) => body.setAttribute("data-theme", value), theme);
    await page.setViewportSize({ width: 320, height: 740 });
    await navigate("Settings");
    const shortcuts = page.getByRole("navigation", { name: "Settings shortcuts" });
    const first = shortcuts.getByRole("link").first();
    await first.focus();
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveCSS("outline-style", "solid");
    await expect(focused).toHaveCSS("outline-width", "2px");
    const sizes = await shortcuts.locator("small").evaluateAll(elements => elements.map(element => parseFloat(getComputedStyle(element).fontSize)));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `.validation/ui-settings-${theme}.png`, fullPage: true });
    await navigate("Finance");
    await page.getByRole("button", { name: "Records", exact: true }).click();
    const title = page.getByLabel("Title", { exact: true });
    await title.fill("Design reflow draft");
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const overflow = await page.locator("main *").evaluateAll(elements => elements.filter(element => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.right > innerWidth + 1 && !element.closest(".table-wrap");
    }).map(element => `${element.tagName}.${element.className}: ${Math.round(element.getBoundingClientRect().right)}`));
    expect(overflow).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(title).toHaveValue("Design reflow draft");
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter(v => ["critical", "serious"].includes(v.impact || ""))).toEqual([]);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: ".validation/ui-finance-records.png", fullPage: true });
});

test("requester can inspect, cancel a withdrawal, withdraw and restore saved history filters", async ({
  page,
}) => {
  await loginAs(page, "test-staff");
  await page
    .getByRole("button", { name: /Request leave/ })
    .click();
  await page.getByLabel("Title", { exact: true }).fill("Site cover leave");
  await page.getByLabel("First day").fill("2026-12-14");
  await page.getByLabel("Last day").fill("2026-12-16");
  await page.getByLabel("Details", { exact: true }).fill("Cover is arranged.");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await page.getByRole("button", { name: "View stuck requests" }).click();
  await expect(page.getByLabel("Show requests")).toHaveValue("stuck");
  await page.getByRole("button", { name: "Open Site cover leave" }).click();
  const detail = page.getByRole("complementary", {
    name: "Selected request details",
  });
  await expect(
    detail.getByRole("heading", { name: "Activity timeline" }),
  ).toBeVisible();
  await expect(
    detail.getByText("Submitted request", { exact: true }),
  ).toBeVisible();
  await detail
    .getByRole("button", { name: "Withdraw request", exact: true })
    .click();
  await detail.getByRole("button", { name: "Keep request unchanged" }).click();
  await expect(
    detail.getByRole("button", { name: "Withdraw request", exact: true }),
  ).toBeVisible();
  await detail
    .getByRole("button", { name: "Withdraw request", exact: true })
    .click();
  await detail
    .getByLabel("Withdrawal reason (optional)")
    .fill("The site programme changed.");
  await detail.getByRole("button", { name: "Confirm withdrawal" }).click();
  await expect(
    page.getByText("Request withdrawn. Completed steps remain in its history."),
  ).toBeVisible();
  await expect(
    detail.getByText("The site programme changed.", { exact: true }),
  ).toBeVisible();
  await expect(
    detail.getByRole("button", { name: "Withdraw request", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Show requests").selectOption("mine");
  await page.getByLabel("Request status").selectOption("cancelled");
  await expect(
    page.getByRole("button", { name: "Open Site cover leave" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Helpdesk", exact: true }).click();
  await page
    .getByRole("button", { name: "Inbox", exact: true })
    .first()
    .click();
  await expect(page.getByLabel("Show requests")).toHaveValue("mine");
  await expect(page.getByLabel("Request status")).toHaveValue("cancelled");
  await page.getByRole("button", { name: "Open Site cover leave" }).focus();
  await page.keyboard.press("j");
  await page.keyboard.press("Enter");
  await expect(
    detail.getByRole("heading", { name: "Site cover leave" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(
    axe.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.screenshot({
    path: ".validation/approval-withdrawal-mobile.png",
    fullPage: true,
  });
});

test("document centre creates, submits, releases and revises a draft", async ({
  page,
}) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Documents", exact: true }).click();
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.getByRole("button", { name: "New document", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Field inspection report");
  await page.getByLabel("Project", { exact: true }).fill("P014");
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page.getByText("Field inspection report", { exact: true })).toBeVisible();

  const row = page.getByRole("row").filter({ hasText: "Field inspection report" });
  await row.locator('input[type="file"]').setInputFiles({ name: "report.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\nSynthetic test file") });
  await expect(row.getByRole("button", { name: "Download local file" })).toBeVisible();
  await row.getByRole("button", { name: "Submit for review", exact: true }).click();
  await expect(row).toContainText("In review");
  await row.getByRole("button", { name: "Release", exact: true }).click();
  await expect(row).toContainText("Released");
  await row.getByRole("button", { name: "Create revision", exact: true }).click();
  await expect(page.getByText("Field inspection report", { exact: true })).toHaveCount(2);
});

test("request detail retains rejection reason and keyboard shortcuts do not fire while typing", async ({
  page,
}) => {
  await loginAs(page);
  await page.getByRole("button", { name: /^Open Roofing materials/ }).click();
  const detail = page.getByRole("complementary", {
    name: "Selected request details",
  });
  await expect(
    detail.getByText("Supplier quote reviewed.", { exact: true }),
  ).toHaveCount(2);
  await detail.focus();
  await page.keyboard.press("s");
  const reason = detail.getByLabel("Reason for sending back");
  await expect(reason).toBeFocused();
  await reason.fill("Attach the updated quote.");
  await reason.press("a");
  await expect(reason).toHaveValue("Attach the updated quote.a");
  await reason.fill("Attach the updated quote.");
  await detail.getByRole("button", { name: "Confirm send back" }).click();
  await expect(
    detail.getByText("Attach the updated quote.", { exact: true }),
  ).toHaveCount(2);
  await expect(
    detail.getByRole("button", { name: "Approve", exact: true }),
  ).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(
    axe.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact || ""),
    ),
  ).toEqual([]);
  await page.screenshot({
    path: ".validation/approval-timeline-desktop.png",
    fullPage: true,
  });
});

test("settings preferences customize the finance dashboard and stay profile-scoped", async ({
  page,
}) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Profile", exact: true })).toBeVisible();
  await expect(page.getByLabel("Upload profile photo")).toBeDisabled();
  await expect(page.getByText(/disabled in the synthetic preview/)).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator(".settings-mobile-header")).toBeVisible();
  await expect(page.locator(".settings-mobile-header h2")).toHaveText("Settings");
  await expect(page.locator(".settings-mobile-profile")).toBeVisible();
  await expect(page.locator(".mobile-nav").getByRole("button", { name: "Profile" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".topbar")).toBeHidden();
  await page.getByRole("navigation", { name: "Settings shortcuts" }).getByRole("link", { name: /Finance visuals/ }).click();

  const styles = page.locator(".settings-choice-group").nth(1);
  const lineChoice = styles.getByRole("button", { name: /Line/ });
  await lineChoice.click();
  await expect(lineChoice).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("status")).toContainText("saved for this profile");

  await page.getByRole("button", { name: "Finance", exact: true }).click();
  await expect(page.getByRole("img", { name: /displayed as a line chart/ })).toBeVisible();
  await page.getByRole("button", { name: "Records", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Dashboard expense");
  await page.getByLabel(/Lines — CSV/).fill("Travel,1,125000");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: "Dashboard expense" })).toBeVisible();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(page.getByText("1 records in this view", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /displayed as a line chart/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(v => ["critical", "serious"].includes(v.impact || ""))).toEqual([]);

  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByLabel("Development profile").selectOption("test-staff");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const secondProfileStyles = page.locator(".settings-choice-group").nth(1);
  await expect(secondProfileStyles.getByRole("button", { name: /Columns/ })).toHaveAttribute("aria-pressed", "true");
});

test("forced colours resolves to solid glass", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await loginAs(page);
  await expect(page.locator("html")).toHaveAttribute("data-glass", "solid");
});

test("user can switch glass to solid in Settings", async ({ page }) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const glass = page.locator(".settings-choice-group").filter({ has: page.getByText("Glass", { exact: true }) });
  await glass.getByRole("button", { name: /Solid/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-glass", "solid");
});

test("glass is never nested or placed on main content", async ({ page }) => {
  await loginAs(page);
  const nestedDetails = await page.locator(".lg .lg").evaluateAll((elements) =>
    elements.map((element) => ({
      className: element.className,
      backdropFilter: getComputedStyle(element).backdropFilter,
      glass: document.documentElement.dataset.glass,
    })),
  );
  const nested = nestedDetails.filter((item) =>
    item.backdropFilter !== "none" && item.glass !== "solid",
  ).length;
  expect(nestedDetails, JSON.stringify(nestedDetails)).toEqual([]);
  expect(await page.locator("main .lg:not([role='dialog']):not([role='menu'])").count()).toBe(0);
});
