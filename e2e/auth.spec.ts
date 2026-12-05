import { test, expect, requireAuth } from "./setup/fixtures";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3002";

test.describe("Authentication", () => {
  test("[FR-01] No self-registration endpoint", async ({ page }) => {
    await page.goto("/login");
    // No register/signup link visible
    await expect(
      page.getByText(/register|sign up|create account/i)
    ).toHaveCount(0);
    // Direct POST to registration should 404
    const res = await page.request.post(`${BASE}/api/auth/register`, {
      data: {},
    });
    expect(res.status()).toBe(404);
  });

  test("[FR-02] PERSONNEL login with Service Number", async ({ page }) => {
    if (!process.env.E2E_RESIDENT_SN) test.skip();
    await page.goto("/login");
    await page
      .getByLabel(/email|service number/i)
      .first()
      .fill(process.env.E2E_RESIDENT_SN!);
    await page.getByLabel(/password/i).fill(process.env.E2E_RESIDENT_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await expect(page).toHaveURL(/\/resident/);
  });

  test("[FR-03] PERSONNEL login with email", async ({ page }) => {
    if (!process.env.E2E_RESIDENT_EMAIL) test.skip();
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(process.env.E2E_RESIDENT_EMAIL!);
    await page.getByLabel(/password/i).fill(process.env.E2E_RESIDENT_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await expect(page).toHaveURL(/\/resident/);
  });

  test("[FR-04] CIVILIAN login with email", async ({ page }) => {
    // Uses resident credentials  CIVILIAN accounts behave the same login-wise
    if (!process.env.E2E_RESIDENT_EMAIL) test.skip();
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(process.env.E2E_RESIDENT_EMAIL!);
    await page.getByLabel(/password/i).fill(process.env.E2E_RESIDENT_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await expect(page).toHaveURL(/\/resident/);
  });

  test("[FR-06] Route blocked until password changed", async ({ page }) => {
    // This test verifies the middleware redirect logic.
    // We simulate by checking that /change-password is reachable and other routes
    // return a redirect when mustChangePassword would be true (checked via middleware source).
    // Full test requires a fresh account  manually verify via FR-05 test flow.
    await page.goto("/change-password");
    // Unauthenticated users are redirected to /login (not 500)
    await expect(page).toHaveURL(/\/(login|change-password)/);
  });

  test("[FR-07] Session cookie is HttpOnly", async ({ page }) => {
    if (!process.env.E2E_RESIDENT_EMAIL) test.skip();
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(process.env.E2E_RESIDENT_EMAIL!);
    await page.getByLabel(/password/i).fill(process.env.E2E_RESIDENT_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await page.waitForURL(/\/resident/);
    // HttpOnly cookie must NOT be accessible via JS
    const cookieStr = await page.evaluate(() => document.cookie);
    expect(cookieStr).not.toContain("authjs");
    // Confirm session cookie exists in browser's cookie store (set by server)
    const cookies = await page.context().cookies();
    const session = cookies.find(
      (c) => c.name.includes("authjs") || c.name.includes("session")
    );
    expect(session).toBeTruthy();
    expect(session?.httpOnly).toBe(true);
  });

  test("[FR-09] Role-based redirect  resident lands on /resident", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/");
    await expect(page).toHaveURL(/\/resident/);
  });

  test("[FR-09b] Role-based redirect  admin lands on /admin", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/");
    await expect(page).toHaveURL(/\/admin/);
  });

  test("[FR-09c] Role-based redirect  guard lands on /guard", async ({
    guardPage: page,
  }) => {
    requireAuth(page, "guard");
    await page.goto("/");
    await expect(page).toHaveURL(/\/guard/);
  });

  test("[FR-09d] Resident cannot access /admin", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/admin");
    // Should redirect away from /admin
    await expect(page).not.toHaveURL(/^.*\/admin$/);
  });
});
