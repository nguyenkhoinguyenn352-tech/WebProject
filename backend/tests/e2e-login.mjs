/**
 * One-time, interactive sign-in to the deployed Work Logger site.
 * Saves the app's short-lived JWT and user info locally only.
 * Never commit backend/.auth/session.json or share its contents.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const baseURL = (process.env.E2E_BASE_URL || 'https://webproject-frontend-app-2jtd.vercel.app').replace(/\/$/, '');
const authPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.auth/session.json');

const browser = await chromium.launch({ headless: false });
try {
  const page = await browser.newPage();
  await page.goto(`${baseURL}/login.html`);
  console.log(`Sign in manually in the opened browser window: ${baseURL}/login.html`);
  console.log('Use an existing authorized Google account. Do not paste any token into chat.');
  await page.waitForURL(url => url.pathname.endsWith('/app.html'), { timeout: 0 });
  await page.waitForFunction(() => Boolean(sessionStorage.getItem('token')), null, { timeout: 20_000 });
  const session = await page.evaluate(() => ({
    token: sessionStorage.getItem('token'),
    user: JSON.parse(sessionStorage.getItem('user') || 'null'),
  }));
  if (!session.token || !session.user) throw new Error('No authenticated Work Logger session was detected.');
  await mkdir(path.dirname(authPath), { recursive: true });
  await writeFile(authPath, JSON.stringify(session, null, 2), { mode: 0o600 });
  console.log('Authenticated session saved locally under backend/.auth/session.json.');
  console.log('Now run: npx playwright test');
} finally {
  await browser.close();
}
