# NAF Base Access Control v1 — UAT Testing Guide
**App URL:** https://estate-access-v1-1.vercel.app  
**Date of delivery:** 2026-12-06  
**Tester:** Use a laptop + a phone side by side where possible (simulate gate device on phone, resident on laptop)

---

## Seed Accounts — Ready to Use
All passwords are `ChangeMe123!`

| Role | Email | Service Number | House / Gate |
|------|-------|---------------|--------------|
| Admin | admin@example.com | NAF/ADMIN1 | — |
| Resident (Personnel) | resident@example.com | NAF/12345 | Block B, Flat 12 |
| Resident (Personnel) | adeola@example.com | NAF/23456 | Block C, Flat 18 |
| Resident (Civilian) | fatima@example.com | *(email only)* | Block A, Flat 06 |

> Gates are accessed via gate credentials (not individual guard accounts). Set credentials and pair devices via **Admin → Gates** (see Section 1.6b).

**Gate login credentials** (set by admin — see Section 1.6b):

| Gate | Username | Password |
|------|----------|----------|
| Main Base Gate | main-gate | *(set during test)* |
| ATC Gate | atc-gate | *(set during test)* |
| AFIT Back Gate | afit-back-gate | *(set during test)* |

> **Tip:** Open each role in a separate browser profile (or use Incognito for the second one) so you don't have to keep logging out.

---

## SECTION 1 — Admin: Account Management

### 1.1 Create a single PERSONNEL account
1. Log in as **admin@example.com**
2. Go to **Users & Accounts → Create Account**
3. Fill in:
   - Full name: `Bello Musa`
   - Email: `bello.musa@naftest.com`
   - Role: `Resident`
   - User type: `Personnel`
   - Service number: `NAF/99001`
   - House number: `Block G, Flat 01`
   - Phone: `08099990001`
4. Click **Create account**
5. ✅ Green credentials banner appears with a temp password — **copy it**
6. Open a new Incognito tab → go to the app → log in as `bello.musa@naftest.com` with that temp password
7. ✅ Redirected to `/change-password` (forced change screen, NOT the dashboard)
8. Set a new password (e.g. `Test1234!`) → submit
9. ✅ Redirected to resident dashboard

---

### 1.2 Create a single CIVILIAN account
1. Still as admin → **Create Account**
2. Fill in:
   - Full name: `Ngozi Eze`
   - Email: `ngozi.eze@naftest.com`
   - Role: `Resident`
   - User type: `Civilian`
   - House number: `Block H, Flat 05`
   - Phone: `08099990002`
   - *(No service number field should be visible)*
3. Click **Create account**
4. ✅ Credentials banner appears. Confirm no service number in the credentials.
5. Log in as Ngozi in Incognito → ✅ forced password change appears

---

### 1.3 Bulk import (2 Personnel + 1 Civilian)
1. Admin → **Users & Accounts → Bulk Import**
2. Click **⬇ Download CSV Template** → file downloads as `bulk-import-template.csv`
3. Open it in Excel or Google Sheets — confirm headers are correct:
   `fullName, email, houseNumber, phone, userType, serviceNumber`
4. Close that file. Now upload the ready-made test file:
   - Use the file at `testing/data/bulk-import-sample.csv` (or drag it in)
5. Click **Import**
6. ✅ "3 accounts created" success message
7. ✅ "View temporary passwords" section shows all 3 names with temp passwords
8. Go to **All Accounts** tab → confirm Taiwo Adebayo, Chukwuemeka Obi, Grace Nwosu all appear

---

### 1.4 Deactivate and reactivate an account
1. Find **Grace Nwosu** in the users list
2. Click **…** (actions menu) → **Deactivate** → confirm
3. ✅ Status changes to "Inactive"
4. Try logging in as Grace in Incognito → ✅ login rejected
5. Back in admin → click **…** → **Activate** → confirm
6. ✅ Status returns to "Active" — Grace can log in again

---

### 1.5 Reset password
1. Find **Ibrahim Musa** (resident@example.com) in the user list
2. Click **…** → **Reset password** → confirm
3. ✅ Credentials banner shows new temp password
4. Log in as Ibrahim with the new temp password → ✅ forced change screen appears
5. Set new password (e.g. `Test5678!`) → continue

---

### 1.6a Gate management (create/rename/deactivate)
1. Admin → **Gates → Add gate**
2. Name: `Test Gate`, description: `Temporary test gate`
3. Save → ✅ appears in list
4. Click **…** next to Test Gate → **Edit** → rename to `Rear Gate` → save → ✅ name updates
5. Click **…** → **Deactivate** → ✅ status shows inactive
6. ✅ The deactivated gate retains any existing device pairing (pairing is NOT cleared by deactivating)
7. Click **…** → **Activate** → ✅ gate reactivates

---

### 1.6b Set gate credentials and pair a device
This section tests the per-gate login system. Each physical gate tablet has its own shared credentials bound to that specific device.

**Step A — Set credentials**
1. Admin → **Gates**
2. Find **Main Base Gate** in the list → click **…** → **Set credentials**
3. Enter:
   - Username: `main-gate`
   - Password: `GatePass1!`
4. Use the **eye icon** to toggle the password field visibility → confirm it shows/hides
5. Click **Save** → ✅ "Credentials saved" toast appears

**Step B — Pair the device (URL method)**
1. Still on the Gates page → click **…** → **Pair device** next to Main Base Gate
2. ✅ Dialog opens with both a **setup URL** and a **QR code** for pairing
3. Copy the URL → open it in a **new browser tab** (this simulates opening it on the gate tablet)
4. ✅ Green success page: "Device paired successfully — this device is now registered for Main Base Gate"
5. ✅ Table row now shows a **green "Paired" badge** and the **date/time** the device was paired
6. ✅ Hovering over the paired date shows the full timestamp

**Step C — Verify re-pair is blocked**
1. Back on the Gates page → click **…** next to Main Base Gate
2. ✅ The **Pair device** option is **greyed out / not available** — a device is already paired
3. Only **Reset pairing** is available (a separate destructive action)

**Step D — Log in as a gate**
1. In the same browser tab where you just paired the device (Step B), navigate to `/login`
2. Enter username: `main-gate` and password: `GatePass1!`
3. Click **Sign in**
4. ✅ Taken directly to the guard scanner screen (no sidebar — gate layout)
5. ✅ Top bar shows the gate name: **Main Base Gate**
6. ✅ QR scanner and permit search box are both visible

**Step E — Verify device binding (security check)**
1. Open an **Incognito window** (a device that was never paired)
2. Try logging in with `main-gate` / `GatePass1!`
3. ✅ Login fails with: "This device is not registered for this gate. Please open the setup link on the gate tablet."
4. ✅ The gate session cannot be used from an unpaired device

**Step F — Reset pairing**
1. Admin → **Gates** → click **…** next to Main Base Gate → **Reset pairing**
2. ✅ Confirmation dialog: "Reset device pairing for Main Base Gate?"
3. Confirm → ✅ Paired badge disappears; date column is blank
4. ✅ "Pair device" option is available again
5. The gate credentials (username/password) are **not** affected — only the device binding is removed
6. Try logging in as `main-gate` on the previously-paired device → ✅ login rejected ("device not registered")

---

### 1.6c Gate activity log (audit trail per gate)
Each gate has a full activity log showing every entry, exit, and denial in chronological order.

1. Admin → **Gates**
2. Click the **name of Main Base Gate** (or navigate to `/admin/gates/[id]`)
3. ✅ Per-gate activity page loads with:
   - **Summary cards** at the top: Entries today, Currently inside, Exits today, Denied today
   - **Date range filter** (defaults to today)
4. ✅ Events are grouped by date, each showing time, event type (ENTRY / EXIT / DENIED / DEP_ENTRY / DEP_EXIT), person name, and "Gate device" as the actor
5. Change the date range to cover the last 7 days → ✅ historical events appear
6. ✅ Click **Export CSV** → download a CSV with all events in the selected range
7. ✅ Each event row shows the event badge colour: green for entry, blue for exit, red for denied

---

### 1.7 Dashboard stats
1. Admin → **Dashboard**
2. ✅ All stat cards render: Visitors today, Currently inside, Active permits, Entries today, Exits today, Expected today, Cancelled permits
3. All numbers are numeric (not NaN or error)

---

### 1.8 Audit log
1. Admin → **Audit Log**
2. ✅ Page loads without error
3. ✅ Entries show for actions already performed (CREATE_USER, BULK_CREATE_USERS, SET_GATE_CREDENTIALS, PAIR_GATE_DEVICE, etc.)
4. Each row shows actor name, action type, and timestamp

---

### 1.9 Export CSV
1. Admin → **Permit Monitoring**
2. Click **Export CSV**
3. ✅ CSV file downloads named `permits-*.csv`
4. Open in Excel → confirm rows and headers are correct

---

### 1.10 Permit rules
1. Admin → **Permit Rules**
2. ✅ Current rule shows: max free days (30), charge per day (₦500), currency (NGN)
3. Change max free days to `5` → save
4. *(We will test the effect of this in Section 2.5 below)*
5. Change it back to `30` after testing

---

### 1.11 Dependent pass management (admin view)
1. Admin → **Dependent Passes**
2. For a **PENDING** dependent: click **…** → ✅ shows **Approve** option
3. For an **ACTIVE** dependent: click **…** → ✅ shows **Renew** and **Revoke** options
4. For an **EXPIRED** dependent: click **…** → ✅ shows **Renew** option only
5. For a **REVOKED** dependent: ✅ no **…** menu shown at all — there are no actions available

---

## SECTION 2 — Resident: Permit Management

### 2.1 Create a simple visitor permit
1. Log in as **resident@example.com** (use updated password from 1.5 or reset again)
2. Click **New Permit** in sidebar
3. Fill in:
   - Visitor name: `John Okafor`
   - Phone: `08055550001`
   - Purpose: `Personal visit`
   - Visit date: *today*
   - Expected arrival: `09:00`
   - Expected departure: `17:00`
4. Click **Create approved permit**
5. ✅ Redirected to permit detail page
6. ✅ Permit number shows in format `EST-YYYYMMDD-XXXXXX`
7. ✅ QR code is visible on the page
8. ✅ Status badge shows **APPROVED**
9. **Copy the permit number** — you'll need it in Section 3

---

### 2.2 Create permit with a photo
1. Create another permit:
   - Visitor name: `Amaka Chukwu`
   - Phone: `08055550002`
   - Purpose: `Church visit`
   - Date: today
   - Times: 10:00 – 15:00
   - Attach a photo (any JPEG from your phone/camera)
2. Submit → ✅ permit detail shows visitor photo
3. Right-click the photo → Open in new tab
4. ✅ URL starts with `https://res.cloudinary.com/` (not a base64 string)

---

### 2.3 Time validation
1. New Permit → fill required fields
2. Set arrival: `17:00`, departure: `09:00` (departure before arrival)
3. Submit
4. ✅ Error: "Start time must be before end time" — form does NOT submit

---

### 2.4 Cancel a permit
1. Create a future permit (visit date = tomorrow)
2. On the permit detail page → click **Cancel permit**
3. ✅ Status changes to CANCELLED
4. Try using this permit number on the guard screen → ✅ shows CANCELLED badge

---

### 2.5 Extended (multi-day) permit with charge
1. Admin must have changed max free days to `5` (from step 1.10)
2. New Permit → tick **Multi-day permit**
3. Set start date: today, end date: 10 days from now
4. ✅ Amber warning appears: "Extended permit — charge applies"
5. ✅ Submit button is DISABLED until acknowledgement is ticked
6. Tick the acknowledgement checkbox → ✅ button becomes enabled
7. Submit → permit created successfully
8. Reset max free days back to 30 in admin

---

### 2.6 Resident dashboard
1. Go to `/resident`
2. ✅ "New Permit" shortcut link is visible
3. ✅ Stat cards show (permits today, etc.)
4. Click **New Permit** shortcut → ✅ navigates to `/resident/permits/new`

---

## SECTION 3 — Gate: Permit Verification & Entry

> The scanner screen is accessed **only via gate credentials** on a paired device (Section 1.6b). There are no individual guard accounts — the gate itself is the authenticated actor.

### 3.1 Verify a valid permit by number
1. Log in using gate credentials on the paired device (from Section 1.6b)
2. In the **Permit Number / QR Token** field, type the permit number from Section 2.1
3. Click **Verify permit**
4. ✅ VALID badge (green)
5. ✅ Shows: visitor name, resident name, house number, purpose, visit date, times
6. ✅ **Grant Entry** and **Deny Entry** buttons appear

---

### 3.2 Grant entry
1. After verifying the permit above → click **Grant Entry**
2. ✅ "Entry granted" confirmation appears
3. Verify the same permit number again
4. ✅ Shows ALREADY USED or INSIDE badge
5. ✅ Grant Entry button is gone — cannot grant twice

---

### 3.3 Deny entry with reason
1. Create a fresh permit as resident → back to guard screen
2. Verify the new permit → click **Deny Entry**
3. ✅ Reason text box appears
4. Type: `Visitor could not provide valid ID`
5. Click **Confirm Denial**
6. ✅ DENIED confirmation shown

---

### 3.4 Record exit
1. The permit from 3.2 is currently INSIDE
2. Verify it again → ✅ **Mark Exit** button appears (instead of Grant Entry)
3. Click **Mark Exit**
4. ✅ Exit recorded confirmation
5. As resident, check that permit detail shows exit time

---

### 3.5 Scan a QR code
1. On the guard screen, tap the QR scanner viewfinder
2. Hold the resident's permit QR (from `/resident/permits/[id]` or the shared pass image)
3. ✅ Scanner auto-reads the QR → permit details appear without typing anything
4. ✅ Overlay shows "QR captured" and a **Scan next** button to clear and scan another

---

### 3.6 Unknown permit number
1. Guard screen → type `EST-00000000-ZZZZZZ`
2. Click Verify
3. ✅ NOT FOUND badge

---

### 3.7 Guard dashboard stats
1. On the guard homepage
2. ✅ "Currently inside" counter visible
3. ✅ "Expected today" counter visible
4. ✅ "Entries today" counter visible
5. After granting entry in 3.2, revisit dashboard — entries count should have incremented

---

### 3.8 Search by visitor name
1. Guard screen → search box (name / resident / house)
2. Type `Amaka` (from permit in 2.2)
3. ✅ Amaka Chukwu's permit appears in results

---

## SECTION 4 — Dependent Pass System (Base Residents)

### 4.1 Resident registers a dependent
1. Log in as **resident@example.com**
2. Sidebar → **Base Residents → Register resident**
3. Fill in:
   - Full name: `Hauwa Ibrahim`
   - Phone: `08077770001`
   - Relationship: `Spouse`
   - Photo: attach any photo
4. Submit
5. ✅ Hauwa appears in Base Residents list with **Pending approval** badge

---

### 4.2 Admin approves the dependent
1. Log in as admin → **Dependent Passes**
2. ✅ Hauwa Ibrahim shows under Pending tab
3. Click **…** → **Approve**
4. Set start date: today, end date: 90 days from now
5. Click **Confirm**
6. ✅ Status changes to ACTIVE
7. As resident → check Base Residents page → ✅ Hauwa shows ACTIVE badge and pass number `DEP-YYYYMMDD-XXXXXX`

---

### 4.3 Guard uses clearance list
1. Log in as gate → scroll to **Clearance List** section (bottom of guard screen)
2. Search: `Hauwa`
3. ✅ Result card shows: photo, name, relationship (Spouse), resident name, house number, pass number, validity, ACTIVE PASS badge
4. Click **Log Entry**
5. ✅ Entry logged confirmation
6. Result card now shows **✓ Currently inside** and **Record Exit** button

---

### 4.4 Record dependent exit
1. Still on clearance list with Hauwa showing "Currently inside"
2. Click **Record Exit**
3. ✅ Exit recorded
4. Card goes back to showing last entry date (not "currently inside")
5. **Log Entry** button is available again (re-entry allowed — unlike visitor permits)

---

### 4.5 Admin revokes a dependent pass
1. Admin → Dependent Passes → find Hauwa Ibrahim
2. Click **…** → **Revoke** → confirm
3. ✅ Status changes to REVOKED
4. ✅ The **…** menu disappears — no actions available on a revoked pass
5. Guard searches for Hauwa → result shows REVOKED badge → no Log Entry button

---

### 4.6 Renew an expired dependent pass
1. Admin → Dependent Passes → find a dependent with status **EXPIRED**
   *(If none exist, change Hauwa's end date to yesterday to simulate expiry, or wait for the nightly cron)*
2. Click **…** → **Renew**
3. Set a new end date 90 days from today → Confirm
4. ✅ Status returns to ACTIVE

---

### 4.7 Nightly auto-expiry (verify the cron logic)
Every day at **23:59**, the system automatically sets any dependent pass whose end date has passed to `EXPIRED`. The admin does not need to manually expire passes.

To verify the logic works (without waiting for midnight):
1. Admin → Dependent Passes → find an ACTIVE pass
2. Note the end date — if it has already passed, the pass will be marked EXPIRED automatically at 23:59
3. ✅ The next morning, check Admin → Dependent Passes → that pass now shows **EXPIRED** status
4. ✅ Admin can then click **…** → **Renew** to issue a new validity period

> **For immediate testing:** Set a dependent's end date to yesterday (edit in DB or via admin approve/renew with a past date to simulate), then trigger `GET /api/cron/expire-dependents` with the CRON_SECRET header — it will flip the status immediately.

---

### 4.8 Download and share a dependent pass image
1. As resident → **Base Residents** → click on an ACTIVE dependent (e.g. Hauwa)
2. Click **…** next to the dependent card → **Share Pass**
3. ✅ Phone OS share sheet appears with the pass image (PNG)
4. Click **…** → **Download Pass** → ✅ PNG file saves to device

---

## SECTION 5 — Household Member (Spouse invites her own visitors)

### 5.1 Resident creates a household account for spouse
1. Log in as **adeola@example.com** (Adeola Johnson, Block C Flat 18)
2. Sidebar → **My Household → Add household member**
3. Fill in:
   - Full name: `Funmi Johnson`
   - Email: `funmi.johnson@naftest.com`
   - Phone: `08066660001`
   - Relationship: `Spouse`
4. Click **Create account**
5. ✅ Green credentials banner shows Funmi's email + temp password — **note them down**
6. ✅ Note confirms house number is **Block C, Flat 18** (same as Adeola's)

---

### 5.2 Spouse logs in and creates her own permit
1. Open Incognito → log in as `funmi.johnson@naftest.com` with temp password
2. ✅ Forced password change screen → set new password
3. ✅ Resident dashboard loads — house number shows Block C, Flat 18
4. Create a new permit:
   - Visitor name: `Pastor James Adeyemi`
   - Phone: `08044440001`
   - Purpose: `Church fellowship`
   - Date: today, times 14:00–18:00
5. ✅ Permit created with Funmi's name and Block C, Flat 18 as the resident
6. Guard verifies it → ✅ VALID — shows "Resident: Funmi Johnson, Block C, Flat 18"

---

### 5.3 Admin can see household linkage
1. Admin → Users & Accounts → find Funmi Johnson
2. ✅ Under her house number, small amber note: **"Household · Adeola Johnson"**

---

### 5.4 Household member management via … menu
1. Log back in as Adeola → **My Household**
2. Click **…** next to Funmi Johnson
3. ✅ Dropdown shows: **Edit**, **Reset credentials** (if first login pending), **Deactivate**
4. Click **Edit** → update phone number → ✅ saves correctly
5. Click **…** → **Deactivate** → confirm
6. ✅ Funmi's status shows Inactive
7. Try logging in as Funmi → ✅ login rejected

---

## SECTION 6 — Offline & PWA (quick checks)

### 6.1 Manifest and service worker
1. Open the app in Chrome → DevTools (F12)
2. → **Application** → **Manifest**
3. ✅ App name, icons (192px and 512px), theme colour, display: standalone all present
4. → **Service Workers** → ✅ sw.js is "activated and running"

### 6.2 Offline shell
1. Visit `/login` page while online
2. DevTools → **Network** tab → check **Offline**
3. Hard refresh (Ctrl+Shift+R)
4. ✅ Login page still renders (not a browser error screen)
5. Uncheck Offline

### 6.3 Offline banner (no false positive on mobile)
1. Log in as a resident on a **mobile phone with active internet**
2. ✅ No offline banner should appear — the banner must NOT fire on a connected device
3. Put the phone in Airplane Mode
4. ✅ Amber "You are offline" banner appears
5. Turn Airplane Mode off → ✅ banner disappears

> **Previous bug (now fixed):** The offline banner was falsely triggering on mobile PWA even with a live connection. It now only activates on a real `offline` browser event.

---

## SECTION 7 — Notifications

### 7.1 In-app notification on visitor entry
1. Log in as **resident@example.com** (keep tab open)
2. Create a new permit for today
3. On the **guard screen** (different tab/browser), verify and grant entry for that permit
4. Back on resident tab → check notifications (bell icon or `/resident/notifications`)
5. ✅ Notification: "Your visitor [name] has arrived at [Gate] at [HH:MM]"

---

## Quick Pre-Delivery Checklist
Run through each of these in the final 15 minutes before handover:

- [ ] Can log in as Admin and Resident with seed credentials
- [ ] Admin can create a user and see temp password
- [ ] Resident can create a permit and see QR code
- [ ] Gate can verify that permit number and grant entry
- [ ] Gate can record exit
- [ ] Dependent pass: resident registers → admin approves → guard uses clearance list
- [ ] Household: resident adds family member → family member can create permits
- [ ] Offline banner appears when network is cut (NOT before)
- [ ] Admin audit log shows SET_GATE_CREDENTIALS and PAIR_GATE_DEVICE actions
- [ ] Admin can set gate credentials and generate a setup URL + QR code
- [ ] Opening the setup URL on a device pairs it; table shows paired date
- [ ] Gate login works on the paired device and lands on the scanner
- [ ] Gate login is rejected on an unpaired device
- [ ] Deactivating a gate does NOT clear device pairing
- [ ] "Reset pairing" clears the device binding and blocks further logins from that device
- [ ] Gate activity log shows entries, exits, and denials with timestamps
- [ ] Gate activity log CSV export downloads correctly
- [ ] … (actions) dropdown works in: Admin Users, Admin Dependents, Resident Base Residents, My Household, Admin Gates
- [ ] Revoked dependents have no … menu (no actions available)
- [ ] Nightly cron expires active dependents past their end date at 23:59
- [ ] No red errors in browser console on any page

---

## Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| Login rejected with correct credentials | Account may be deactivated — check admin Users list |
| "Start time must be before end time" error | Swap the arrival/departure times |
| Photo not uploading | Check internet connection — Cloudinary upload requires network |
| QR code not visible | Try hard refresh; it renders client-side |
| Clearance list shows no results | Dependent pass status must be ACTIVE (admin must approve first) |
| Household member can't log in | Check if deactivated in My Household page |
| Extended permit button stays disabled | Tick the charge acknowledgement checkbox first |
| Gate login rejected: "device not registered" | The gate credentials have not been paired on this device. Admin must generate a setup URL and open it on this specific tablet first. |
| Gate setup URL shows "token expired or invalid" | Setup links expire after 2 hours. Admin must click "Pair device" again to generate a fresh link. |
| "Pair device" option is greyed out / missing | A device is already paired. Use "Reset pairing" first to unpair the existing device. |
| Gate login rejected after reset pairing | Expected — the previously paired device is deregistered. Open the new setup URL on the new device. |
| Dependent still shows ACTIVE after end date passes | The nightly cron runs at 23:59. If testing during the day, trigger the cron manually with the CRON_SECRET or wait until after midnight. |
| Scan shows only "!" with no permit details | Ensure the gate is logged in on a paired device. If testing from a plain browser session, log out and log back in via gate credentials on the paired device. |
