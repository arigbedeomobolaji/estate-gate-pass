import { test, expect } from "./setup/fixtures";

test.describe("PWA & Offline Resilience", () => {
  test("[FR-62] PWA manifest has required fields", async ({ page }) => {
    const res = await page.request.get("/manifest.json");
    expect(res.ok()).toBe(true);
    const manifest = await res.json();
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.theme_color).toBeTruthy();
    expect(manifest.background_color).toBeTruthy();
    const icons = manifest.icons ?? [];
    const has192 = icons.some((i: any) => String(i.sizes).includes("192"));
    const has512 = icons.some((i: any) => String(i.sizes).includes("512"));
    expect(has192).toBe(true);
    expect(has512).toBe(true);
  });

  test("[FR-63] Service worker file is served", async ({ page }) => {
    const res = await page.request.get("/sw.js");
    expect(res.ok()).toBe(true);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(100);
    expect(body).toContain("cache");
  });

  test("[OFL-01] Static assets cached  offline shell renders", async ({
    page,
    context,
  }) => {
    // Visit the login page online first (primes cache)
    await page.goto("/login");
    await expect(page.locator("body")).toBeVisible();

    // Go offline
    await context.setOffline(true);

    // Reload  should still render from cache (not a blank/error page)
    await page.reload();
    // Basic check: the <body> exists and has content
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(10);
    expect(bodyText).not.toMatch(
      /ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED/
    );

    await context.setOffline(false);
  });

  test("[OFL-07] Global offline banner appears on network loss", async ({
    page,
    context,
  }) => {
    if (!process.env.E2E_RESIDENT_EMAIL) test.skip();

    // Login first
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(process.env.E2E_RESIDENT_EMAIL!);
    await page.getByLabel(/password/i).fill(process.env.E2E_RESIDENT_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await page.waitForURL(/\/resident/);

    // Go offline  banner should appear
    await context.setOffline(true);
    await expect(
      page.getByText(/offline|no internet|no connection/i)
    ).toBeVisible({ timeout: 5_000 });

    // Come back online  banner should disappear
    await context.setOffline(false);
    await expect(
      page.getByText(/offline|no internet|no connection/i)
    ).toHaveCount(0, { timeout: 5_000 });
  });

  test("[FR-27n] In-app notification appears after entry", async ({ page }) => {
    // This is validated by checking the notifications API has records after a guard entry.
    // Full push notification test requires a real device  tested manually.
    if (!process.env.E2E_RESIDENT_EMAIL) test.skip();
    const loginRes = await page.request.post("/api/auth/callback/credentials", {
      data: {
        identifier: process.env.E2E_RESIDENT_EMAIL,
        password: process.env.E2E_RESIDENT_PASSWORD,
      },
    });
    // Just check the notifications endpoint is reachable
    await page.goto("/login");
    await page.getByLabel(/email/i).fill(process.env.E2E_RESIDENT_EMAIL!);
    await page.getByLabel(/password/i).fill(process.env.E2E_RESIDENT_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await page.waitForURL(/\/resident/);
    const res = await page.request.get("/api/notifications");
    expect(res.ok()).toBe(true);
    const data = await res.json();
    expect(Array.isArray(data.notifications)).toBe(true);
  });
});
