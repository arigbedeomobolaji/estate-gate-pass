import { chromium } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3002';

async function saveSession(email: string, password: string, file: string) {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE}/login`);
  await page.getByLabel(/email|service number/i).first().fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: /sign in|log in/i }).click();
  // Wait until past login page
  await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 15_000 });

  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  await context.storagNAF Base({ path: file });
  await browser.close();
}

export default async function globalSetup() {
  const missing: string[] = [];
  if (!process.env.E2E_RESIDENT_EMAIL)  missing.push('E2E_RESIDENT_EMAIL');
  if (!process.env.E2E_RESIDENT_PASSWORD) missing.push('E2E_RESIDENT_PASSWORD');
  if (!process.env.E2E_ADMIN_EMAIL)    missing.push('E2E_ADMIN_EMAIL');
  if (!process.env.E2E_ADMIN_PASSWORD) missing.push('E2E_ADMIN_PASSWORD');
  if (!process.env.E2E_GUARD_EMAIL)    missing.push('E2E_GUARD_EMAIL');
  if (!process.env.E2E_GUARD_PASSWORD) missing.push('E2E_GUARD_PASSWORD');

  if (missing.length > 0) {
    console.warn(`\n⚠  Missing E2E env vars: ${missing.join(', ')}`);
    console.warn('   Copy .env.test.example → .env.test and fill in credentials.\n');
    return;
  }

  console.log('  E2E global setup: saving auth sessions…');
  await saveSession(process.env.E2E_RESIDENT_EMAIL!, process.env.E2E_RESIDENT_PASSWORD!, '.auth/resident.json');
  await saveSession(process.env.E2E_ADMIN_EMAIL!,    process.env.E2E_ADMIN_PASSWORD!,    '.auth/admin.json');
  await saveSession(process.env.E2E_GUARD_EMAIL!,    process.env.E2E_GUARD_PASSWORD!,    '.auth/guard.json');
  console.log('  Auth sessions saved.\n');
}
