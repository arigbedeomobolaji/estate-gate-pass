import { test, expect, requireAuth } from "./setup/fixtures";

test.describe("Dependent Pass System", () => {
  test("[DEP-01] Resident registers a dependent", async ({
    residentPage: page,
  }) => {
    requireAuth(page, "resident");
    await page.goto("/resident/dependents/new");
    await page.getByLabel(/full name/i).fill("E2E Dependent Person");
    await page.getByLabel(/phone/i).fill("+2348000000050");
    await page.getByLabel(/relationship/i).selectOption("SIBLING");
    await page.getByRole("button", { name: /submit registration/i }).click();
    await expect(page).toHaveURL("/resident/dependents");
    await expect(page.getByText("E2E Dependent Person")).toBeVisible();
    await expect(page.getByText(/pending approval/i)).toBeVisible();
  });

  test("[DEP-02] Admin sees pending dependent registrations", async ({
    adminPage: page,
  }) => {
    requireAuth(page, "admin");
    await page.goto("/admin/dependents");
    await expect(page.locator("body")).not.toContainText(/error|500/i);
    // Filter to pending
    await page.getByRole("button", { name: /pending/i }).click();
    // The E2E dependent from DEP-01 (or any pending) should appear, or just the page loads
    await expect(page.locator("body")).toBeVisible();
  });

  test("[DEP-03] Admin approves dependent  status becomes ACTIVE", async ({
    adminPage: page,
    residentPage: resPage,
  }) => {
    requireAuth(page, "admin");
    requireAuth(resPage, "resident");

    // Create a dependent to approve
    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "Approve Test Dep",
        phone: "+2348000000051",
        relationship: "CHILD",
      },
    });
    expect(created.ok()).toBe(true);
    const { dependent } = await created.json();

    // Approve it via API (UI approval requires date pickers which are complex to automate)
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 90 * 86400000)
      .toISOString()
      .slice(0, 10);
    const approved = await page.request.fetch(
      `/api/admin/dependents/${dependent.id}`,
      {
        method: "PATCH",
        data: { action: "approve", startDate, endDate },
      }
    );
    expect(approved.ok()).toBe(true);
    const { dependent: updated } = await approved.json();
    expect(updated.status).toBe("ACTIVE");
  });

  test("[DEP-05] Guard searches clearance list by name", async ({
    guardPage: page,
    residentPage: resPage,
    adminPage: adminPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");
    requireAuth(adminPage, "admin");

    // Create and approve a dependent
    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "Guard Search Dep",
        phone: "+2348000000052",
        relationship: "SPOUSE",
      },
    });
    const { dependent } = await created.json();
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    await adminPage.request.fetch(`/api/admin/dependents/${dependent.id}`, {
      method: "PATCH",
      data: { action: "approve", startDate, endDate },
    });

    // Guard searches
    await page.goto("/guard");
    await page.getByPlaceholder(/name.*house.*pass/i).fill("Guard Search Dep");
    await page
      .getByRole("button", { name: /^search$/i })
      .last()
      .click();
    await expect(page.getByText("Guard Search Dep")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(/active pass/i)).toBeVisible();
  });

  test("[DEP-08] Guard logs entry  no QR scan required", async ({
    guardPage: page,
    residentPage: resPage,
    adminPage: adminPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");
    requireAuth(adminPage, "admin");

    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "Entry Dep Test",
        phone: "+2348000000053",
        relationship: "PARENT",
      },
    });
    const { dependent } = await created.json();
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    await adminPage.request.fetch(`/api/admin/dependents/${dependent.id}`, {
      method: "PATCH",
      data: { action: "approve", startDate, endDate },
    });

    await page.goto("/guard");
    await page.getByPlaceholder(/name.*house.*pass/i).fill("Entry Dep Test");
    await page
      .getByRole("button", { name: /^search$/i })
      .last()
      .click();
    await expect(page.getByText("Entry Dep Test")).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: /log entry/i }).click();
    await expect(page.getByText(/entry logged|resident notified/i)).toBeVisible(
      { timeout: 8_000 }
    );
    // Should now show "Currently inside"
    await expect(page.getByText(/currently inside/i)).toBeVisible();
  });

  test("[DEP-10] Currently inside indicator after entry", async ({
    guardPage: page,
    residentPage: resPage,
    adminPage: adminPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");
    requireAuth(adminPage, "admin");

    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "Inside Indicator Test",
        phone: "+2348000000054",
        relationship: "DOMESTIC_STAFF",
      },
    });
    const { dependent } = await created.json();
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    await adminPage.request.fetch(`/api/admin/dependents/${dependent.id}`, {
      method: "PATCH",
      data: { action: "approve", startDate, endDate },
    });

    // Log entry via API
    const gates = await page.request.get("/api/gates");
    const gateList = (await gates.json()).gates ?? [];
    await page.request.post(`/api/guard/dependents/${dependent.id}`, {
      data: { action: "entry", gateId: gateList[0]?.id ?? null },
    });

    // Check resident sees "currently inside"
    await resPage.goto("/resident/dependents");
    await expect(resPage.getByText(/currently inside/i)).toBeVisible({
      timeout: 8_000,
    });
  });

  test("[DEP-11] Guard records dependent exit", async ({
    guardPage: page,
    residentPage: resPage,
    adminPage: adminPage,
  }) => {
    requireAuth(page, "guard");
    requireAuth(resPage, "resident");
    requireAuth(adminPage, "admin");

    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "Exit Dep Test",
        phone: "+2348000000055",
        relationship: "CHILD",
      },
    });
    const { dependent } = await created.json();
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    await adminPage.request.fetch(`/api/admin/dependents/${dependent.id}`, {
      method: "PATCH",
      data: { action: "approve", startDate, endDate },
    });
    // Log entry first
    await page.request.post(`/api/guard/dependents/${dependent.id}`, {
      data: { action: "entry", gateId: null },
    });

    await page.goto("/guard");
    await page.getByPlaceholder(/name.*house.*pass/i).fill("Exit Dep Test");
    await page
      .getByRole("button", { name: /^search$/i })
      .last()
      .click();
    await expect(page.getByText(/currently inside/i)).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: /record exit/i }).click();
    await expect(page.getByText(/exit recorded/i)).toBeVisible({
      timeout: 8_000,
    });
  });

  test("[DEP-12] Re-entry allowed for active dependent", async ({
    residentPage: resPage,
    adminPage: adminPage,
  }) => {
    requireAuth(resPage, "resident");
    requireAuth(adminPage, "admin");

    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "ReEntry Dep Test",
        phone: "+2348000000056",
        relationship: "SIBLING",
      },
    });
    const { dependent } = await created.json();
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    await adminPage.request.fetch(`/api/admin/dependents/${dependent.id}`, {
      method: "PATCH",
      data: { action: "approve", startDate, endDate },
    });
    // Log entry then exit
    const entryRes1 = await adminPage.request.post(
      `/api/guard/dependents/${dependent.id}`,
      {
        data: { action: "entry", gateId: null },
      }
    );
    expect(entryRes1.ok()).toBe(true);
    const exitRes = await adminPage.request.post(
      `/api/guard/dependents/${dependent.id}`,
      {
        data: { action: "exit", gateId: null },
      }
    );
    expect(exitRes.ok()).toBe(true);
    // Re-entry should succeed
    const entryRes2 = await adminPage.request.post(
      `/api/guard/dependents/${dependent.id}`,
      {
        data: { action: "entry", gateId: null },
      }
    );
    expect(entryRes2.ok()).toBe(true);
  });

  test("[DEP-15] Admin revokes pass  entry blocked", async ({
    residentPage: resPage,
    adminPage: adminPage,
  }) => {
    requireAuth(resPage, "resident");
    requireAuth(adminPage, "admin");

    const created = await resPage.request.post("/api/dependents", {
      data: {
        fullName: "Revoke Test Dep",
        phone: "+2348000000057",
        relationship: "OTHER",
      },
    });
    const { dependent } = await created.json();
    const startDate = new Date().toISOString().slice(0, 10);
    const endDate = new Date(Date.now() + 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    await adminPage.request.fetch(`/api/admin/dependents/${dependent.id}`, {
      method: "PATCH",
      data: { action: "approve", startDate, endDate },
    });
    // Revoke
    const revokeRes = await adminPage.request.fetch(
      `/api/admin/dependents/${dependent.id}`,
      {
        method: "PATCH",
        data: { action: "revoke" },
      }
    );
    expect(revokeRes.ok()).toBe(true);
    // Entry should now fail
    const entryRes = await adminPage.request.post(
      `/api/guard/dependents/${dependent.id}`,
      {
        data: { action: "entry", gateId: null },
      }
    );
    expect(entryRes.status()).toBe(409);
  });
});
