import { test as base, expect } from "@playwright/test";
import * as fs from "fs";

function authFile(role: "resident" | "admin" | "guard") {
  return `.auth/${role}.json`;
}

function hasAuth(role: "resident" | "admin" | "guard") {
  return fs.existsSync(authFile(role));
}

export const test = base.extend<{
  residentPage: Awaited<ReturnType<(typeof base)["_extendTest"]>>;
  adminPage: Awaited<ReturnType<(typeof base)["_extendTest"]>>;
  guardPage: Awaited<ReturnType<(typeof base)["_extendTest"]>>;
}>({
  // Each fixture opens a context pre-authenticated as that role
  residentPage: async ({ browser }, use) => {
    if (!hasAuth("resident")) {
      await use(null as any);
      return;
    }
    const ctx = await browser.newContext({
      storagNAF Base: authFile("resident"),
    });
    const page = await ctx.newPage();
    await use(page as any);
    await ctx.close();
  },
  adminPage: async ({ browser }, use) => {
    if (!hasAuth("admin")) {
      await use(null as any);
      return;
    }
    const ctx = await browser.newContext({ storagNAF Base: authFile("admin") });
    const page = await ctx.newPage();
    await use(page as any);
    await ctx.close();
  },
  guardPage: async ({ browser }, use) => {
    if (!hasAuth("guard")) {
      await use(null as any);
      return;
    }
    const ctx = await browser.newContext({ storagNAF Base: authFile("guard") });
    const page = await ctx.newPage();
    await use(page as any);
    await ctx.close();
  },
});

export { expect };

/** Skip a test if the required auth session was not saved */
export function requireAuth(page: any, role: string) {
  if (!page)
    throw new Error(`Skipped  ${role} auth not configured. Fill in .env.test.`);
}
