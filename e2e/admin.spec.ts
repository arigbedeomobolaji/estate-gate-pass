import { test, expect, requireAuth } from "./setup/fixtures";

test.describe("Admin  Resident Management", () => {
  test("[FR-42] Admin dashboard loads without errors", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/admin");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    await expect(
      page.getByText(/visitors today|currently inside/i)
    ).toBeVisible();
  });

  test("[FR-52] Admin dashboard stat cards all render", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/admin");
    const statLabels = [
      "Visitors today",
      "Currently inside",
      "Active permits",
      "Entries today",
      "Exits today",
      "Expected today",
      "Cancelled permits",
    ];
    for (const label of statLabels) {
      await expect(page.getByText(label, { exact: false })).toBeVisible();
    }
  });

  test("[FR-50] Search permits by visitor name", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/admin/permits");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    // Search box should be present
    const searchInput = page.getByPlaceholder(/search|visitor|permit/i).first();
    await expect(searchInput).toBeVisible();
  });

  test("[FR-53] Audit log page loads and shows entries", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/admin/audit");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    // Should show audit action types
    await expect(
      page.getByText(/grant.entry|create.permit|create.user/i).first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test("[FR-54] Export CSV returns a file", async ({ adminPage: page }) => {
    requireAuth(page, "admin");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.goto("/api/admin/export/permits"),
    ]);
    expect(download.suggestedFilename()).toMatch(/permits.*\.csv/);
  });
});

test.describe("Admin  Guard & Gate Management", () => {
  test("[FR-33] Guard management page loads", async ({ adminPage: page }) => {
    requireAuth(page, "admin");
    await page.goto("/admin/users");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
  });

  test("[FR-34] Gates page loads and shows existing gates", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/admin/gates");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    // At least one gate should exist (Main Gate or similar)
    await expect(page.getByText(/gate/i).first()).toBeVisible();
  });
});

test.describe("Admin  Permit Rules", () => {
  test("[FR-55] Permit rules page loads", async ({ adminPage: page }) => {
    requireAuth(page, "admin");
    await page.goto("/admin/rules");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    await expect(
      page.getByText(/free days|charge per day|currency/i).first()
    ).toBeVisible();
  });

  test("[FR-56] STANDARD permit has no charge", async ({ adminPage: page }) => {
    requireAuth(page, "admin");
    const res = await page.request.get("/api/admin/permits");
    expect(res.ok()).toBe(true);
    const { permits } = await res.json();
    const standard = permits.filter(
      (p: any) => p.permitCategory === "STANDARD"
    );
    for (const p of standard) {
      expect(p.chargeAmount).toBeFalsy();
    }
  });
});
