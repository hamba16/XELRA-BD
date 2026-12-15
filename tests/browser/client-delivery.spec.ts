import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
async function login(page: import('@playwright/test').Page, profile: string) {
 await page.goto('/'); await page.getByLabel('Development profile').selectOption(profile);
 await page.getByRole('button', { name: 'Log in', exact: true }).click();
}
test('directors manage a client relationship and project update without leaving the workspace', async ({ page }) => {
 await login(page, 'test-director');
 await page.locator('.rail nav').getByRole('button', { name: 'Projects', exact: true }).click();
 await page.getByRole('button', { name: 'Client portfolio', exact: true }).click();
 await page.getByRole('button', { name: 'New client relationship', exact: true }).click();
 await page.getByLabel('Client name', { exact: true }).fill('Synthetic delivery client');
 await page.getByLabel('Internal relationship notes', { exact: true }).fill('Internal briefing');
 await page.getByRole('form', { name: 'New client relationship', exact: true }).getByRole('button', { name: 'Save changes', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Synthetic delivery client' })).toBeVisible();
 await page.keyboard.press('Control+k');
 await page.getByLabel('Find a page or action').fill('Synthetic delivery client');
 await page.locator('.cmdk').getByRole('button', { name: /Synthetic delivery client/ }).click();
 await expect(page.getByRole('button', { name: 'Show all permitted clients', exact: true })).toBeVisible();
 await page.getByRole('button', { name: 'Project register', exact: true }).click();
 await page.getByText('Client relationship and owner', { exact: true }).click();
 await page.getByLabel('Client relationship', { exact: true }).selectOption({ label: 'Synthetic delivery client' });
 await page.getByRole('form', { name: 'Project ownership and client visibility' }).getByRole('button', { name: 'Save changes', exact: true }).click();
 await page.getByLabel('Project update', { exact: true }).fill('Survey evidence reviewed and delivery scheduled.');
 await page.getByLabel('Update audience').selectOption('shared');
 await page.getByRole('button', { name: 'Publish update', exact: true }).click();
 await expect(page.getByRole('cell', { name: 'Survey evidence reviewed and delivery scheduled.' })).toBeVisible();
 await page.getByRole('button', { name: 'Client portfolio', exact: true }).click();
 await page.getByRole('link', { name: /P014.*Kampala/ }).click();
 await expect(page.getByRole('heading', { name: 'Project documents', exact: true })).toBeVisible();
});
test('client landing omits internal costs and offers an accessible project view', async ({ page }) => {
 const errors: string[] = []; page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
 await login(page, 'test-client');
 await expect(page.getByRole('heading', { name: 'Your project overview' })).toBeVisible();
 await expect(page.getByLabel('Your project', { exact: true })).toBeVisible();
 await expect(page.getByText('Recorded cost', { exact: true })).toHaveCount(0);
 await expect(page.getByText('Budget remaining', { exact: true })).toHaveCount(0);
 await page.getByRole('navigation', { name: 'Client project sections' }).getByRole('button', { name: 'Invoices', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Your invoices and recorded payments' })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Client portfolio', exact: true })).toHaveCount(0);
 await page.setViewportSize({ width: 375, height: 812 });
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 const axe = await new AxeBuilder({ page }).analyze();
 expect(axe.violations.filter(v => ['critical', 'serious'].includes(v.impact || ''))).toEqual([]);
 expect(errors).toEqual([]);
});

test('client requests retain drafts between sections and can receive a follow-up response', async ({ page }) => {
 await login(page, 'test-client');
 const sections = page.getByRole('navigation', { name: 'Client project sections' });
 await sections.getByRole('button', { name: 'Requests and work' }).click();
 await page.getByRole('button', { name: 'New project request', exact: true }).click();
 await page.getByLabel('Work title', { exact: true }).fill('Clarify outlet position');
 await page.getByLabel('What is needed?', { exact: true }).fill('Please confirm the marked survey outlet.');
 await sections.getByRole('button', { name: 'Messages', exact: true }).click();
 await sections.getByRole('button', { name: 'Requests and work' }).click();
 await page.getByRole('button', { name: 'New project request', exact: true }).click();
 await expect(page.getByLabel('Work title', { exact: true })).toHaveValue('Clarify outlet position');
 await page.getByRole('button', { name: 'Send project request', exact: true }).click();
 await page.getByRole('button', { name: 'Clarify outlet position', exact: true }).click();
 await page.getByLabel('Progress, evidence or response').fill('The location is marked on the shared drawing.');
 await page.getByRole('form', { name: 'Update work and evidence' }).getByRole('button', { name: 'Save changes', exact: true }).click();
 await expect(page.getByRole('cell', { name: 'The location is marked on the shared drawing.' })).toBeVisible();
 await expect(page.getByLabel('Work owner', { exact: true })).toHaveCount(0);
});

test('assigned work progresses through review and opens from authorised search and activity', async ({ page }) => {
 await login(page, 'test-director');
 await page.locator('.rail nav').getByRole('button', { name: 'Projects', exact: true }).click();
 await page.getByRole('button', { name: 'Assign work', exact: true }).click();
 await page.getByLabel('Work title', { exact: true }).fill('Set out survey controls');
 await page.getByLabel('What is needed?', { exact: true }).fill('Check the control points against the site notes.');
 await page.getByRole('button', { name: 'Create work item', exact: true }).click();
 await page.getByRole('button', { name: 'Set out survey controls', exact: true }).click();
 for (const [status,note] of [['in_progress','Control check started'],['in_review','All control points checked'],['completed','Evidence reviewed and accepted']]) {
  await page.getByLabel('Work status', { exact: true }).selectOption(status);
  await page.getByLabel('Progress, evidence or response').fill(note);
  await page.getByRole('form', { name: 'Update work and evidence' }).getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('cell', { name: note, exact: true })).toBeVisible();
 }
 await page.keyboard.press('Control+k');
 await page.getByLabel('Find a page or action').fill('Set out survey controls');
 await page.locator('.cmdk').getByRole('button', { name: /Set out survey controls/ }).click();
 await expect(page.getByRole('heading', { name: 'Set out survey controls', exact: true })).toBeVisible();
 await page.getByRole('button', { name: 'Notifications', exact: true }).click();
 const notifications = page.getByRole('dialog', { name: 'Your notifications', exact: true });
 await notifications.getByRole('link', { name: 'Work updated', exact: true }).first().click();
 await expect(notifications).not.toBeVisible();
 await expect(page.getByRole('heading', { name: 'Set out survey controls', exact: true })).toBeVisible();
});
