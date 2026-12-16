import { test, expect, type Page } from "@playwright/test";

declare global {
  interface Window {
    __operationsCalls: { name: string; args: Record<string, unknown> }[];
    __renderOperations: (props: Record<string, unknown>) => void;
  }
}

async function mount(page: Page, component: "Registers" | "Checklists" | "FinancialRecords", permissions: string[], props: Record<string, unknown>, fixtures: Record<string, unknown> = {}) {
  await page.goto("/");
  await page.evaluate(async ({ component, permissions, props, fixtures }) => {
    const source = await (await fetch("/src/main.tsx")).text();
    const reactPath = source.match(/from\s+["']([^"']*\/react\.js[^"']*)["']/)?.[1];
    const domPath = source.match(/from\s+["']([^"']*\/react-dom_client\.js[^"']*)["']/)?.[1];
    if (!reactPath || !domPath) throw Error("Vite React entry points were not found.");
    const reactModule = await import(reactPath), domModule = await import(domPath);
    const React = reactModule.default || reactModule, { createRoot } = domModule.default || domModule;
    const business = await import("/src/BusinessWorkspace.tsx"), finance = await import("/src/FinanceWorkspace.tsx");
    const Component = component === "FinancialRecords" ? finance.FinancialRecords : business[component];
    const host = document.createElement("main");
    host.id = "operations-workspace-test";
    document.body.append(host);
    document.querySelector<HTMLElement>("#root")!.hidden = true;
    const data = {
      profile: { id: "sample-operations-owner", name: "Sample Operations Owner", principal: "staff", permissions, divisions: ["ENG"] },
      requests: [], projects: [], documents: [], records: [], people: [{ id: "sample-operations-owner", full_name: "Sample Operations Owner" }],
    };
    window.__operationsCalls = [];
    const backend = { rpc: async (name: string, args: Record<string, unknown> = {}) => {
      window.__operationsCalls.push({ name, args });
      return fixtures[name] ?? [];
    } };
    const root = createRoot(host);
    window.__renderOperations = extra => root.render(React.createElement(Component, { backend, data, onChanged: () => {}, ...props, ...extra }));
    window.__renderOperations({});
  }, { component, permissions, props, fixtures });
  return page.locator("#operations-workspace-test");
}

test("fixed asset registers preserve structured details and unknown record data", async ({ page }) => {
  const record = { id: "sample-asset", module: "assets", division: "ENG", title: "Sample meter", version: 2, status: "active", expires_on: null, owner_id: "sample-operations-owner", data: { description: "Sample instrument", tag: "S-01", serial: "SAMPLE-02", location: "Sample store", category: "Survey", condition: "Good", retained: { note: "Keep this metadata" } } };
  const host = await mount(page, "Registers", ["registers.manage"], { fixedModule: "assets" }, { register_page: [record], record_detail: { record, timeline: [], custody: [] }, delivery_items: { items: [], has_more: false }, update_record: 3 });
  await expect(host.getByLabel("Register", { exact: true })).toHaveCount(0);
  await expect(host.getByText("S-01", { exact: true })).toBeVisible();
  await host.getByRole("button", { name: "Sample meter", exact: true }).click();
  const edit = host.getByRole("form", { name: "Update record" });
  await expect(edit.getByLabel("Serial number", { exact: true })).toHaveValue("SAMPLE-02");
  await edit.getByLabel("Location", { exact: true }).fill("Sample site");
  await edit.getByLabel("Condition", { exact: true }).fill("Needs inspection");
  await edit.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__operationsCalls.filter(call => call.name === "update_record").length)).toBe(1);
  const update = await page.evaluate(() => window.__operationsCalls.find(call => call.name === "update_record")!.args);
  expect(update.p_data).toEqual({ ...record.data, location: "Sample site", condition: "Needs inspection" });
  expect(update.p_version).toBe(2);
  const create = host.getByRole("form", { name: "Add assets record" });
  await create.getByLabel("Title", { exact: true }).fill("Sample kit");
  await create.getByLabel("Description", { exact: true }).fill("Sample capture kit");
  await create.getByLabel("Asset tag", { exact: true }).fill(" S-03 ");
  await create.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__operationsCalls.filter(call => call.name === "create_record").length)).toBe(1);
  const created = await page.evaluate(() => window.__operationsCalls.find(call => call.name === "create_record")!.args);
  expect(created.p_module).toBe("assets");
  expect(created.p_data).toMatchObject({ tag: "S-03", serial: "", location: "", category: "", condition: "" });
});

test("an unavailable fixed register does not issue a read or write request", async ({ page }) => {
  const host = await mount(page, "Registers", ["hr.manage"], { fixedModule: "assets" });
  await expect(host.getByText("This register is not assigned to your profile.")).toBeVisible();
  expect(await page.evaluate(() => window.__operationsCalls)).toEqual([]);
  await expect(host.locator("form")).toHaveCount(0);
});

test("checklist categories filter known runs and keep separate form drafts", async ({ page }) => {
  const run = (id: string, template_id: string, title: string) => ({ id, template_id, title, subject: "Sample subject", owner_id: "sample-operations-owner", status: "open", version: 1, items: [{ title: "Sample task", done: false }] });
  const host = await mount(page, "Checklists", ["checklists.manage"], { kind: "project" }, { checklist_workspace: {
    templates: [{ id: "sample-project-template", title: "Sample project template", kind: "project" }, { id: "sample-asset-template", title: "Sample asset template", kind: "asset" }],
    runs: [run("sample-project-run", "sample-project-template", "Project check"), run("sample-asset-run", "sample-asset-template", "Asset check")],
  } });
  await expect(host.getByRole("heading", { name: "Project check · Sample subject" })).toBeVisible();
  await expect(host.getByRole("heading", { name: "Asset check · Sample subject" })).toHaveCount(0);
  await expect(host.getByLabel("Workflow", { exact: true }).locator("option")).toHaveText(["Project"]);
  await host.getByLabel("Title", { exact: true }).fill("Project draft kept");
  await page.evaluate(() => window.__renderOperations({ kind: "asset" }));
  await expect(host.getByRole("heading", { name: "Asset check · Sample subject" })).toBeVisible();
  await expect(host.getByLabel("Title", { exact: true })).toHaveValue("");
  await host.getByLabel("Title", { exact: true }).fill("Asset draft kept");
  await page.evaluate(() => window.__renderOperations({ kind: "project" }));
  await expect(host.getByLabel("Title", { exact: true })).toHaveValue("Project draft kept");
});

test("staff retain actionable own runs when checklist categories are unavailable", async ({ page }) => {
  const host = await mount(page, "Checklists", ["checklists.read"], { kind: "asset" }, { checklist_workspace: { templates: [], runs: [{ id: "sample-own-run", template_id: "unavailable-template", title: "Own sample checklist", subject: "Sample subject", owner_id: "sample-operations-owner", status: "open", version: 1, items: [{ title: "Keep own task", done: false }] }] } });
  await expect(host.getByRole("heading", { name: "Other assigned checklists — category unavailable" })).toBeVisible();
  await expect(host.getByRole("heading", { name: "Own sample checklist · Sample subject" })).toBeVisible();
  await host.getByRole("button", { name: "Complete task", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__operationsCalls.filter(call => call.name === "check_checklist_item").length)).toBe(1);
  await expect(host.getByRole("form", { name: "Create checklist template" })).toHaveCount(0);
  await expect(host.getByLabel("Reference checklist starter")).toHaveCount(0);
});

test("reference checklist selection preserves separate drafts and writes only through an explicit existing form submission", async ({ page }) => {
  const host = await mount(page, "Checklists", ["checklists.manage"], { kind: "project" }, { checklist_workspace: { templates: [], runs: [] } });
  const form = host.getByRole("form", { name: "Create checklist template" });
  await form.getByLabel("Title", { exact: true }).fill("Keep this blank draft");
  await host.getByLabel("Reference checklist starter").selectOption("site-inspection-reporting");
  await expect(form.getByLabel("Title", { exact: true })).toHaveValue("Site inspection and reporting");
  await expect(form.getByLabel("Tasks — one per line", { exact: true })).toHaveValue(/Owner: Site engineer.*Evidence:.*Due:/);
  await form.getByLabel("Title", { exact: true }).fill("Reviewed site procedure");
  await host.getByLabel("Reference checklist starter").selectOption("variation-order");
  await expect(form.getByLabel("Title", { exact: true })).toHaveValue("Variation order review");
  await host.getByLabel("Reference checklist starter").selectOption("");
  await expect(form.getByLabel("Title", { exact: true })).toHaveValue("Keep this blank draft");
  await host.getByLabel("Reference checklist starter").selectOption("site-inspection-reporting");
  await expect(form.getByLabel("Title", { exact: true })).toHaveValue("Reviewed site procedure");
  expect(await page.evaluate(() => window.__operationsCalls.filter(call => call.name !== "checklist_workspace"))).toEqual([]);
  await form.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__operationsCalls.filter(call => call.name === "create_checklist_template").length)).toBe(1);
  const saved = await page.evaluate(() => window.__operationsCalls.find(call => call.name === "create_checklist_template")!.args);
  expect(saved).toMatchObject({ p_title: "Reviewed site procedure", p_kind: "project", p_division: "ENG" });
  expect((saved.p_items as string[]).every(item => item.length <= 300 && item.includes("Evidence:") && item.includes("Due:"))).toBe(true);
  expect(await page.evaluate(() => window.__operationsCalls.some(call => call.name === "start_checklist"))).toBe(false);
});

test("procurement limits records, actions, exports and draft types to procurement", async ({ page }) => {
  const row = (kind: string, title: string) => ({ id: `sample-${kind}`, kind, title, division: "ENG", status: "draft", total_ugx: 1, version: 1, created_by: "sample-operations-owner", lines: [{ description: "Sample line", quantity: 1, unit_ugx: 1 }] });
  const host = await mount(page, "FinancialRecords", ["finance.manage"], { procurement: true }, { financial_page: [row("expense", "Hidden expense"), row("invoice", "Hidden invoice"), row("requisition", "Visible requisition"), row("purchase-order", "Visible purchase order"), row("supplier-bill", "Visible supplier bill")], register_page: [] });
  await expect(host.getByText("Hidden expense", { exact: true })).toHaveCount(0);
  await expect(host.getByText("Hidden invoice", { exact: true })).toHaveCount(0);
  await expect(host.getByRole("button", { name: "Visible requisition", exact: true })).toBeVisible();
  await expect(host.getByRole("button", { name: "Submit for approval", exact: true })).toHaveCount(1);
  await expect(host.getByLabel("Record type", { exact: true })).toHaveValue("requisition");
  expect(await host.getByLabel("Record type", { exact: true }).locator("option").evaluateAll(options => options.map(option => (option as HTMLOptionElement).value))).toEqual(["requisition", "purchase-order", "supplier-bill"]);
  await host.getByLabel("Title", { exact: true }).fill("Procurement draft kept");
  await host.getByLabel('Export visible records format').selectOption('csv');
  const downloadPromise = page.waitForEvent("download");
  await host.getByRole("button", { name: "Export visible records", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("xelra-procurement-records.csv");
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const csv = Buffer.concat(chunks).toString("utf8");
  expect(csv).toContain("Visible requisition");
  expect(csv).not.toContain("Hidden expense");
  expect(csv).not.toContain("Hidden invoice");
  await page.evaluate(() => window.__renderOperations({ procurement: false }));
  await expect(host.getByLabel("Title", { exact: true })).toHaveValue("");
  await expect(host.getByLabel("Record type", { exact: true })).toHaveValue("expense");
  await page.evaluate(() => window.__renderOperations({ procurement: true }));
  await expect(host.getByLabel("Title", { exact: true })).toHaveValue("Procurement draft kept");
});
