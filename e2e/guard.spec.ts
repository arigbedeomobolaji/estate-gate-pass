import { test, expect, requireAuth } from "./setup/fixtures";

test.describe("Guard  Permit Verification", () => {
  test("[FR-25] Verify permit by manual permit number", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    // Create a permit as resident
    const today = new Date().toISOString().slice(0, 10);
    const res = await resPage.request.post("/api/permits", {
      data: {
        fullName: "Guard Verify Test",
        phone: "+2348000000010",
        purpose: "guard verification e2e",
        visitDate: today,
        startTime: "00:01",
        endTime: "23:59",
      },
    });
    const { permit } = await res.json();

    // Guard verifies it
    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText(/valid permit/i)).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText("Guard Verify Test")).toBeVisible();
  });

  test("[FR-27v] Verification shows all permit details", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    const today = new Date().toISOString().slice(0, 10);
    const res = await resPage.request.post("/api/permits", {
      data: {
        fullName: "Detail Check Visitor",
        phone: "+2348000000011",
        purpose: "detail verification test",
        visitDate: today,
        startTime: "00:01",
        endTime: "23:59",
        vehicleRegistration: "LAG-999-XY",
      },
    });
    const { permit } = await res.json();

    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText("Detail Check Visitor")).toBeVisible();
    await expect(page.getByText("LAG-999-XY")).toBeVisible();
    await expect(page.getByText("detail verification test")).toBeVisible();
    await expect(page.getByText(permit.permitNumber)).toBeVisible();
  });

  test("[FR-29] NOT_FOUND badge for unknown token", async ({
    guardPage: page,
  }) => {
    requireAuth(page, "guard");
    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill("EST-00000000-ZZZZZZ");
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText(/not found/i)).toBeVisible({ timeout: 8_000 });
  });

  test("[FR-29b] CANCELLED badge for cancelled permit", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    const future = new Date();
    future.setDate(future.getDate() + 3);
    const res = await resPage.request.post("/api/permits", {
      data: {
        fullName: "Cancel Badge Test",
        phone: "+2348000000012",
        purpose: "cancel badge test",
        visitDate: future.toISOString().slice(0, 10),
        startTime: "10:00",
        endTime: "18:00",
      },
    });
    const { permit } = await res.json();
    await resPage.request.post("/api/permits/cancel", {
      data: { permitId: permit.id },
    });

    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText(/cancelled/i)).toBeVisible({ timeout: 8_000 });
  });
});

test.describe("Guard  Entry & Exit", () => {
  test("[FR-23] Grant entry changes status to INSIDE", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    const today = new Date().toISOString().slice(0, 10);
    const res = await resPage.request.post("/api/permits", {
      data: {
        fullName: "Entry Test Visitor",
        phone: "+2348000000020",
        purpose: "entry test",
        visitDate: today,
        startTime: "00:01",
        endTime: "23:59",
      },
    });
    const { permit } = await res.json();

    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText(/valid permit/i)).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: /grant entry/i }).click();
    await expect(page.getByText(/entry granted/i)).toBeVisible({
      timeout: 8_000,
    });

    // Re-verify  should now show ALREADY USED or INSIDE
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText(/already used|inside/i)).toBeVisible({
      timeout: 8_000,
    });
    // Grant Entry button should be gone
    await expect(
      page.getByRole("button", { name: /grant entry/i })
    ).toHaveCount(0);
  });

  test("[FR-24] Double entry is blocked", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    const today = new Date().toISOString().slice(0, 10);
    const res = await resPage.request.post("/api/permits", {
      data: {
        fullName: "Double Entry Test",
        phone: "+2348000000021",
        purpose: "double entry test",
        visitDate: today,
        startTime: "00:01",
        endTime: "23:59",
      },
    });
    const { permit } = await res.json();

    // Grant entry
    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await page.getByRole("button", { name: /grant entry/i }).click();
    await page.waitForTimeout(1000);

    // Try again via API  should fail
    const entryRes = await page.request.post("/api/visits/entry", {
      data: { permitId: permit.id, token: permit.permitNumber, gateId: null },
    });
    expect(entryRes.status()).toBe(409);
  });

  test("[FR-25e] Deny entry records reason", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    const today = new Date().toISOString().slice(0, 10);
    const res = await resPage.request.post("/api/permits", {
      data: {
        fullName: "Deny Test Visitor",
        phone: "+2348000000022",
        purpose: "deny test",
        visitDate: today,
        startTime: "00:01",
        endTime: "23:59",
      },
    });
    const { permit } = await res.json();

    await page.goto("/guard");
    await page.getByLabel(/permit no|qr token/i).fill(permit.permitNumber);
    await page.getByRole("button", { name: /verify permit/i }).click();
    await expect(page.getByText(/valid permit/i)).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: /deny entry/i }).click();
    await page
      .getByPlaceholder(/reason for denial/i)
      .fill("Suspicious behaviour during E2E test");
    await page.getByRole("button", { name: /confirm denial/i }).click();
    await expect(page.getByText(/entry denied/i)).toBeVisible({
      timeout: 8_000,
    });
  });

  test("[FR-26d] Guard dashboard stats visible", async ({
    guardPage: page,
  }) => {
    requireAuth(page, "guard");
    await page.goto("/guard");
    await expect(page.getByText(/currently inside|inside/i)).toBeVisible();
    await expect(page.getByText(/expected today|expected/i)).toBeVisible();
    await expect(page.getByText(/entries today|entries/i)).toBeVisible();
  });

  test("[FR-26s] Search by visitor name returns results", async ({
    guardPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");

    // Create a permit with a unique-ish name
    const today = new Date().toISOString().slice(0, 10);
    await resPage.request.post("/api/permits", {
      data: {
        fullName: "Zephyr SearchTest",
        phone: "+2348000000030",
        purpose: "search test",
        visitDate: today,
        startTime: "00:01",
        endTime: "23:59",
      },
    });

    await page.goto("/guard");
    await page.getByPlaceholder(/visitor.*resident.*house/i).fill("Zephyr");
    await page.getByRole("button", { name: /search/i }).click();
    await expect(page.getByText("Zephyr SearchTest")).toBeVisible({
      timeout: 8_000,
    });
  });
});
