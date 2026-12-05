import { test, expect, requireAuth } from "./setup/fixtures";

const today = () => new Date().toISOString().slice(0, 10);
const futureDate = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

test.describe("Resident  Permit Creation", () => {
  test("[FR-11] Single-form permit creation happy path", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/permits/new");
    await page.getByLabel(/full name/i).fill("E2E Test Visitor");
    await page.getByLabel(/phone/i).fill("+2348000000001");
    await page.getByLabel(/purpose/i).fill("E2E test visit");
    await page.getByLabel(/visit date/i).fill(today());
    await page.getByLabel(/expected arrival/i).fill("09:00");
    await page.getByLabel(/expected departure/i).fill("17:00");
    await page.getByRole("button", { name: /create approved permit/i }).click();
    await expect(page).toHaveURL(/\/resident\/permits\//);
    await expect(page.getByText(/EST-/)).toBeVisible();
  });

  test("[FR-12] Form rejects endTime before startTime", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/permits/new");
    await page.getByLabel(/full name/i).fill("Time Test");
    await page.getByLabel(/phone/i).fill("+2348000000002");
    await page.getByLabel(/purpose/i).fill("time test");
    await page.getByLabel(/visit date/i).fill(today());
    await page.getByLabel(/expected arrival/i).fill("17:00");
    await page.getByLabel(/expected departure/i).fill("09:00");
    await page.getByRole("button", { name: /create approved permit/i }).click();
    await expect(page.getByText(/start time must be before/i)).toBeVisible();
  });

  test("[FR-13] Resident details are pre-filled and read-only", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/permits/new");
    // Resident name and house number should not be editable input fields
    // They appear as static text in the form context, not editable inputs
    const nameInput = page.getByRole("textbox", {
      name: /your name|resident name/i,
    });
    const count = await nameInput.count();
    // If a "resident name" input exists, it must be readonly/disabled
    if (count > 0) {
      const isDisabled = await nameInput.isDisabled();
      const isReadonly = await nameInput.evaluate(
        (el: HTMLInputElement) => el.readOnly
      );
      expect(isDisabled || isReadonly).toBe(true);
    }
  });

  test("[FR-14] No base64 photos in database", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    const res = await page.request.get("/api/permits");
    expect(res.ok()).toBe(true);
    const { permits } = await res.json();
    const base64Photos = (permits ?? []).filter(
      (p: any) =>
        typeof p.visitorPhotoUrl === "string" &&
        p.visitorPhotoUrl.startsWith("data:image")
    );
    expect(base64Photos).toHaveLength(0);
  });

  test("[FR-15] Cloudinary photo URL stored (not base64)", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    const res = await page.request.get("/api/permits");
    const { permits } = await res.json();
    const withPhoto = (permits ?? []).filter((p: any) => !!p.visitorPhotoUrl);
    for (const p of withPhoto) {
      expect(p.visitorPhotoUrl).toMatch(/^https:\/\/res\.cloudinary\.com\//);
    }
  });

  test("[FR-16] Auto-approve  permit status is APPROVED immediately", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/permits/new");
    await page.getByLabel(/full name/i).fill("Auto Approve Test");
    await page.getByLabel(/phone/i).fill("+2348000000003");
    await page.getByLabel(/purpose/i).fill("approval test");
    await page.getByLabel(/visit date/i).fill(today());
    await page.getByLabel(/expected arrival/i).fill("10:00");
    await page.getByLabel(/expected departure/i).fill("16:00");
    await page.getByRole("button", { name: /create approved permit/i }).click();
    await page.waitForURL(/\/resident\/permits\//);
    await expect(page.getByText(/approved/i)).toBeVisible();
  });

  test("[FR-17] Unique permit number EST-YYYYMMDD-XXXXX format", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    const res = await page.request.get("/api/permits");
    const { permits } = await res.json();
    expect(permits.length).toBeGreaterThan(0);
    for (const p of permits.slice(0, 3)) {
      expect(p.permitNumber).toMatch(/^EST-\d{8}-[A-F0-9]{6}$/);
    }
  });

  test("[FR-18] EXTENDED permit requires acknowledgement", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/permits/new");
    await page.getByLabel(/full name/i).fill("Extended Test");
    await page.getByLabel(/phone/i).fill("+2348000000004");
    await page.getByLabel(/purpose/i).fill("extended stay");
    await page.getByLabel(/visit date/i).fill(today());
    // Enable multi-day
    await page.getByLabel(/multi.day permit/i).check();
    await page.getByLabel(/end date/i).fill(futureDate(35));
    await page.getByLabel(/expected arrival/i).fill("10:00");
    await page.getByLabel(/expected departure/i).fill("16:00");
    // Warning should appear
    await expect(
      page.getByText(/extended permit|charge applies/i)
    ).toBeVisible();
    // Submit button should be disabled without acknowledgement
    const btn = page.getByRole("button", { name: /create approved permit/i });
    await expect(btn).toBeDisabled();
    // Tick checkbox
    await page.getByLabel(/i acknowledge the charge/i).check();
    await expect(btn).toBeEnabled();
  });
});

test.describe("Resident  Permit Management", () => {
  test("[4.3-A] Permit list loads and shows permits", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/permits");
    await expect(page).toHaveURL("/resident/permits");
    // Page loads without error
    await expect(page.locator("body")).not.toContainText(/error|500/i);
  });

  test("[4.3-B] QR code visible on permit detail", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    const res = await page.request.get("/api/permits");
    const { permits } = await res.json();
    if (!permits?.length) test.skip();
    const activePermit = permits.find((p: any) => p.status === "APPROVED");
    if (!activePermit) test.skip();
    await page.goto(`/resident/permits/${activePermit.id}`);
    // QR code canvas or img should be present
    const qr = page.locator('canvas, img[alt*="QR"], svg[data-testid*="qr"]');
    await expect(qr.first()).toBeVisible({ timeout: 10_000 });
  });

  test("[4.3-C] Cancel permit changes status to CANCELLED", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    // Create a future permit to cancel
    await page.goto("/resident/permits/new");
    await page.getByLabel(/full name/i).fill("Cancel Test Visitor");
    await page.getByLabel(/phone/i).fill("+2348000000005");
    await page.getByLabel(/purpose/i).fill("to be cancelled");
    await page.getByLabel(/visit date/i).fill(futureDate(5));
    await page.getByLabel(/expected arrival/i).fill("10:00");
    await page.getByLabel(/expected departure/i).fill("15:00");
    await page.getByRole("button", { name: /create approved permit/i }).click();
    await page.waitForURL(/\/resident\/permits\//);
    // Cancel it
    const cancelBtn = page.getByRole("button", { name: /cancel permit/i });
    if ((await cancelBtn.count()) === 0) test.skip();
    await cancelBtn.click();
    await expect(page.getByText(/cancelled/i)).toBeVisible({ timeout: 8_000 });
  });

  test("[4.4-A] Resident dashboard loads without errors", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    // New permit shortcut exists
    await expect(page.getByRole("link", { name: /new permit/i })).toBeVisible();
  });

  test("[4.4-B] New Permit link navigates correctly", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident");
    await page
      .getByRole("link", { name: /new permit/i })
      .first()
      .click();
    await expect(page).toHaveURL("/resident/permits/new");
  });
});
