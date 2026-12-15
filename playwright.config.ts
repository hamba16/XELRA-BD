import { defineConfig } from "@playwright/test";
const browserTestPort = Number(process.env.XELRA_TEST_PORT ?? 3001);
if (!Number.isInteger(browserTestPort) || browserTestPort < 1024 || browserTestPort > 65535) throw Error("XELRA_TEST_PORT must be a port between 1024 and 65535.");
const browserTestOrigin = `http://127.0.0.1:${browserTestPort}`;
const testProfiles = [
  {
    id: "test-director",
    name: "Sample Director",
    principal: "staff",
    permissions: [
      "view.combined",
      "projects.read",
      "documents.read",
      "documents.create",
      "documents.manage",
      "documents.release",
      "people.read",
      "records.read",
      "records.create",
      "approvals.read",
      "payroll.read",
      "expense.depthead",
      "projects.manage", "hr.manage", "people.manage", "checklists.manage",
      "registers.manage", "suppliers.manage", "helpdesk.manage", "audit.read",
      "finance.read", "finance.manage",
    ],
    divisions: ["ENG", "AMG"],
  },
  {
    id: "test-staff",
    name: "Sample Staff",
    principal: "staff",
    permissions: ["leave.read"],
    divisions: ["ENG"],
  },
  {
    id: "test-showcase",
    name: "Sample Showcase Director",
    principal: "staff",
    permissions: [
      "view.combined", "projects.read", "projects.manage", "documents.read", "documents.create", "documents.manage", "documents.release",
      "people.read", "people.manage", "records.read", "records.create", "records.manage", "approvals.read", "payroll.read", "payroll.prepare",
      "expense.depthead", "hr.read", "hr.manage", "checklists.manage", "registers.manage", "suppliers.manage", "helpdesk.manage", "audit.read",
      "audit.finding.approve", "fieldreports.read", "finance.read", "finance.manage", "journal.post", "generic.approve", "leave.read", "leave.approve",
      "expense.approve.central", "expense.approve.fm", "consent.approve", "rbac.grant",
    ],
    divisions: ["ENG", "AMG", "COR"],
  },
  {
    id: "test-it",
    name: "Sample IT Administrator",
    principal: "it_admin",
    permissions: ["ops.read", "helpdesk.manage"],
    divisions: ["COR"],
  },
  {
    id: "test-auditor",
    name: "Sample Auditor",
    principal: "auditor",
    permissions: [],
    divisions: ["COR"],
  },
  { id: 'test-client', name: 'Sample Client', principal: 'client', permissions: [], divisions: ['ENG'] },
];
export default defineConfig({
  testDir: "tests/browser",
  use: { baseURL: browserTestOrigin, headless: true, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run dev -- --port ${browserTestPort}`,
    url: browserTestOrigin,
    reuseExistingServer: !process.env.XELRA_TEST_PORT,
    env: {
      VITE_DEV_LOGIN: "true",
      VITE_DEV_PROFILES: JSON.stringify(testProfiles),
    },
  },
  reporter: "list",
});
