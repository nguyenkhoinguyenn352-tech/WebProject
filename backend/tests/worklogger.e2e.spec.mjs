/**
 * Work Logger: browser E2E tests against the REAL deployed frontend, API and MySQL DB.
 * IMPORTANT: Uses an authorized test account, creates temporary records and cleans up.
 * Start by running `node tests/e2e-login.mjs` from the backend folder.
 * These are real browser workflows, not mocked API responses.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const authPath = path.resolve(dir, '../.auth/session.json');
const baseURL = (process.env.E2E_BASE_URL || 'https://webproject-frontend-app-2jtd.vercel.app').replace(/\/$/, '');
const apiURL = (process.env.E2E_API_URL || 'https://web-project-ashen-three.vercel.app/api').replace(/\/$/, '');
let auth;
let cleanup;

const unique = () => `E2E-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const rowWith = (page, container, text) => page.locator(`${container} .task-row`).filter({ hasText: text });

async function openTab(page, name) {
  await page.locator(`.nav-item[data-page="${name}"]`).click();
  await expect(page.locator(`#page-${name}`)).toHaveClass(/active/);
}

async function waitForCategories(page) {
  await expect.poll(() => page.locator('#category_id option').count()).toBeGreaterThan(1);
}

async function addGroupInUI(page, groupName, code) {
  await openTab(page, 'groups');
  await page.locator('#group_type').selectOption('course');
  await page.locator('#group_name').fill(groupName);
  await page.locator('#group_code').fill(code);
  await page.locator('#groupSubmitButton').click();
  await expect(rowWith(page, '#groupList', groupName)).toBeVisible();
}

async function addWorkLogInUI(page, { description, date, hours, groupCode = '', activityName = '' }) {
  await openTab(page, 'worklogs');
  await waitForCategories(page);
  await page.locator('#work_date').fill(date);
  await page.locator('#hours').fill(String(hours));
  await page.locator('#time_of_day').selectOption('Morning');
  await page.locator('#category_id').selectOption({ index: 1 });
  if (groupCode) {
    const option = page.locator('#group_id option').filter({ hasText: groupCode });
    await expect(option).toHaveCount(1);
    const value = await option.getAttribute('value');
    await page.locator('#group_id').selectOption(value);
    await page.locator('#activity_name').fill(activityName);
  }
  await page.locator('#description').fill(description);
  await page.locator('#workLogSubmitButton').click();
  await expect(rowWith(page, '#workLogList', description)).toBeVisible();
}

async function cleanupByAPI(request) {
  if (!auth?.token || !cleanup) return;
  const headers = { Authorization: `Bearer ${auth.token}` };
  for (const [endpoint, field, names] of [
    ['worklogs', 'description', cleanup.workLogs],
    ['scheduled-items', 'title', cleanup.tasks],
    ['groups', 'group_name', cleanup.groups],
  ]) {
    if (!names.size) continue;
    const listResponse = await request.get(`${apiURL}/${endpoint}`, { headers });
    if (!listResponse.ok()) throw new Error(`Cleanup failed to list ${endpoint}: ${listResponse.status()}`);
    const records = await listResponse.json();
    for (const item of records) {
      if (!names.has(item[field])) continue;
      const id = item.log_id ?? item.item_id ?? item.group_id;
      const response = await request.delete(`${apiURL}/${endpoint}/${id}`, { headers });
      if (!response.ok() && response.status() !== 404) {
        throw new Error(`Cleanup failed: DELETE ${endpoint}/${id} returned ${response.status()}`);
      }
    }
  }
}

test.beforeEach(async ({ page }) => {
  try {
    auth = JSON.parse(readFileSync(authPath, 'utf8'));
  } catch {
    throw new Error('First run: cd backend; node tests/e2e-login.mjs (local session file is missing)');
  }
  if (!auth.token || !auth.user?.name) throw new Error('Stored session is invalid. Run e2e-login.mjs again.');
  cleanup = { workLogs: new Set(), tasks: new Set(), groups: new Set() };
  // Work Logger stores auth in sessionStorage, which Playwright storageState does not preserve.
  // Limit injection to app.html so Logout can clear the session on login.html.
    await page.goto(`${baseURL}/login.html`);

    await page.evaluate(({ token, user }) => {
        sessionStorage.setItem('token', token);
        sessionStorage.setItem('user', JSON.stringify(user));
    }, auth);

    await page.goto(`${baseURL}/app.html`);
    console.log('DEBUG URL:', page.url());

    console.log('DEBUG SESSION:', await page.evaluate(() => ({
        hasToken: !!sessionStorage.getItem('token'),
        hasUser: !!sessionStorage.getItem('user'),
        displayedName: document.getElementById('userName')?.textContent
    })));
  await expect(page.locator('#page-home')).toHaveClass(/active/);
  await expect(page.locator('#userName')).toHaveText(auth.user.name);
});

test.afterEach(async ({ request }) => {
  await cleanupByAPI(request);
});

test('E2E 1: dashboard and navigation display authenticated app pages', async ({ page }) => {
  await expect(page.locator('#scheduledCount')).toHaveText(/^\d+$/);
  await expect(page.locator('#workLogCount')).toHaveText(/^\d+$/);
  for (const name of ['groups', 'schedule', 'worklogs', 'reports', 'home']) {
    await openTab(page, name);
  }
});

test('E2E 2: create, edit, and delete a course group via the UI', async ({ page }) => {
  const tag = unique();
  const first = `${tag}-Course`;
  const edited = `${tag}-Updated`;
  const code = `E2E${tag.replace(/[^a-z0-9]/gi, '').slice(-10).toUpperCase()}`;
  cleanup.groups.add(first);
  cleanup.groups.add(edited);

  await addGroupInUI(page, first, code);
  await rowWith(page, '#groupList', first).getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#groupSubmitButton')).toHaveText('Update Group');
  await page.locator('#group_name').fill(edited);
  await page.locator('#groupSubmitButton').click();
  await expect(rowWith(page, '#groupList', edited)).toBeVisible();
  await expect(rowWith(page, '#groupList', first)).toHaveCount(0);

  page.once('dialog', dialog => dialog.accept());
  await rowWith(page, '#groupList', edited).getByRole('button', { name: 'Delete' }).click();
  await expect(rowWith(page, '#groupList', edited)).toHaveCount(0);
});

test('E2E 3: create, edit, and delete a scheduled task via the UI', async ({ page }) => {
  const original = `${unique()}-Lecture`;
  const updated = `${original}-Updated`;
  cleanup.tasks.add(original);
  cleanup.tasks.add(updated);
  await openTab(page, 'schedule');
  await waitForCategories(page);
  await page.locator('#title').fill(original);
  await page.locator('#item_type').selectOption('Class');
  await page.locator('#schedule_category_id').selectOption({ index: 1 });
  await page.locator('#schedule_time_of_day').selectOption('Morning');
  await page.locator('#start_date').fill('2026-12-06T09:00');
  await page.locator('#scheduleSubmitButton').click();
  await expect(rowWith(page, '#scheduleList', original)).toBeVisible();

  await rowWith(page, '#scheduleList', original).getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#scheduleSubmitButton')).toHaveText('Update Task');
  await page.locator('#title').fill(updated);
  await page.locator('#scheduleSubmitButton').click();
  await expect(rowWith(page, '#scheduleList', updated)).toBeVisible();

  page.once('dialog', dialog => dialog.accept());
  await rowWith(page, '#scheduleList', updated).getByRole('button', { name: 'Delete' }).click();
  await expect(rowWith(page, '#scheduleList', updated)).toHaveCount(0);
});

test('E2E 4: create, edit, and delete a work log via the UI', async ({ page }) => {
  const original = `${unique()}-Preparation`;
  const updated = `${original}-Updated`;
  cleanup.workLogs.add(original);
  cleanup.workLogs.add(updated);
  await addWorkLogInUI(page, { description: original, date: '2026-12-06', hours: 2 });
  await rowWith(page, '#workLogList', original).getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#workLogSubmitButton')).toHaveText('Update Work Log');
  await page.locator('#description').fill(updated);
  await page.locator('#workLogSubmitButton').click();
  await expect(rowWith(page, '#workLogList', updated)).toBeVisible();

  page.once('dialog', dialog => dialog.accept());
  await rowWith(page, '#workLogList', updated).getByRole('button', { name: 'Delete' }).click();
  await expect(rowWith(page, '#workLogList', updated)).toHaveCount(0);
});

test('E2E 5: group two work logs, generate a report, and copy its totals', async ({ page, context }) => {
  const tag = unique();
  const name = `${tag}-Course`;
  const code = `E2E${tag.replace(/[^a-z0-9]/gi, '').slice(-10).toUpperCase()}`;
  const activity = 'Deliver Lectures E2E';
  const first = `${tag}-Lecture-A`;
  const second = `${tag}-Lecture-B`;
  cleanup.groups.add(name);
  cleanup.workLogs.add(first);
  cleanup.workLogs.add(second);

  await addGroupInUI(page, name, code);
  await addWorkLogInUI(page, { description: first, date: '2026-12-04', hours: 2, groupCode: code, activityName: activity });
  await addWorkLogInUI(page, { description: second, date: '2026-12-05', hours: 1.5, groupCode: code, activityName: activity });
  await openTab(page, 'reports');
  await page.locator('#reportFrom').fill('2026-12-01');
  await page.locator('#reportTo').fill('2026-12-31');
  await page.locator('#reportForm button[type="submit"]').click();

  const groupReport = page.locator('#reportResult .report-category').filter({ hasText: code });
  await expect(groupReport).toBeVisible();
  await expect(groupReport).toContainText('Total Hours: 3.5');
  await expect(groupReport).toContainText(`${activity} — 3.5 hours (2 sessions)`);

  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseURL).origin });
  const copiedAlert = page.waitForEvent('dialog');
  await groupReport.getByRole('button', { name: 'Copy' }).click();
  const dialog = await copiedAlert;
  expect(dialog.message()).toBe('Report copied.');
  await dialog.accept();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(`${code} - 3.5 hours total`);
  expect(copied).toContain(`${activity} - 3.5 hours (2 sessions)`);
});

test('E2E 6: logout clears the session and returns to login', async ({ page }) => {
  await page.locator('#logoutButton').click();
  await expect(page).toHaveURL(/\/login\.html(?:\?.*)?$/);
  expect(await page.evaluate(() => sessionStorage.getItem('token'))).toBeNull();
});
