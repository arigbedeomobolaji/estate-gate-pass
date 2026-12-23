export const guideHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>NAF Base Access Control: UAT Testing Guide</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    padding: 0;
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 14px;
    line-height: 1.65;
    color: #1e293b;
    background: #f8fafc;
  }

  .cover {
    background: linear-gradient(135deg, #1e3659 0%, #2a4a7f 100%);
    color: #fff;
    padding: 48px 56px 40px;
  }
  .cover-logo {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 32px;
  }
  .cover-logo-icon {
    width: 48px; height: 48px;
    background: rgba(255,255,255,0.15);
    border-radius: 14px;
    display: flex; align-items: center; justify-content: center;
    font-size: 24px;
  }
  .cover-logo-text { font-size: 15px; font-weight: 700; letter-spacing: -0.2px; }
  .cover-logo-sub  { font-size: 11px; color: rgba(255,255,255,0.5); margin-top: 1px; }
  .cover h1 {
    margin: 0 0 10px;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.5px;
    line-height: 1.2;
  }
  .cover-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    margin-top: 20px;
    font-size: 13px;
    color: rgba(255,255,255,0.7);
  }
  .cover-meta span strong { color: #fff; }

  .page { max-width: 860px; margin: 0 auto; padding: 40px 48px 80px; background: #fff; }

  h1 { display: none; }
  h2 {
    font-size: 17px;
    font-weight: 800;
    color: #fff;
    background: #1e3659;
    padding: 10px 18px;
    border-radius: 8px;
    margin: 44px 0 20px;
    letter-spacing: 0.1px;
  }
  h3 {
    font-size: 14.5px;
    font-weight: 700;
    color: #1e3659;
    margin: 28px 0 10px;
    padding-bottom: 5px;
    border-bottom: 2px solid #e2e8f0;
  }
  h4 {
    font-size: 13px;
    font-weight: 700;
    color: #475569;
    margin: 18px 0 6px;
  }
  p { margin: 0 0 10px; }
  hr {
    border: none;
    border-top: 1px solid #e2e8f0;
    margin: 24px 0;
  }

  ol, ul { margin: 6px 0 10px; padding-left: 22px; }
  li { margin-bottom: 4px; }
  li > ul, li > ol { margin: 4px 0; }

  ul.task-list { list-style: none; padding-left: 4px; }
  ul.task-list li { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 6px; }
  ul.task-list input[type="checkbox"] {
    width: 16px; height: 16px;
    margin-top: 2px;
    accent-color: #1e3659;
    flex-shrink: 0;
  }

  code {
    font-family: 'Cascadia Code', 'Consolas', monospace;
    font-size: 12.5px;
    background: #f1f5f9;
    color: #1e3659;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
  }

  blockquote {
    margin: 12px 0;
    padding: 12px 16px;
    background: #fffbeb;
    border-left: 4px solid #d97706;
    border-radius: 0 8px 8px 0;
    color: #78350f;
    font-size: 13px;
  }
  blockquote p { margin: 0 0 6px; }
  blockquote p:last-child { margin: 0; }
  blockquote strong { color: #92400e; }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    margin: 10px 0 16px;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0,0,0,0.07);
  }
  thead tr { background: #1e3659; color: #fff; }
  thead th {
    padding: 10px 14px;
    text-align: left;
    font-weight: 700;
    font-size: 12px;
    letter-spacing: 0.3px;
  }
  tbody tr:nth-child(odd)  { background: #f8fafc; }
  tbody tr:nth-child(even) { background: #fff; }
  tbody tr:hover { background: #eff6ff; }
  td {
    padding: 9px 14px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
  }
  tbody tr:last-child td { border-bottom: none; }

  .step-block {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 14px 18px;
    margin: 10px 0;
  }
  .step-block strong:first-child {
    display: block;
    color: #1e3659;
    font-size: 13px;
    margin-bottom: 8px;
  }

  .new-badge {
    display: inline-block;
    background: #d97706;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    padding: 1px 7px;
    border-radius: 999px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    margin-left: 8px;
    vertical-align: middle;
  }

  h2 .sec-num {
    display: inline-block;
    background: rgba(255,255,255,0.2);
    border-radius: 999px;
    padding: 1px 9px;
    font-size: 12px;
    margin-right: 6px;
    font-weight: 600;
  }

  @media print {
    body { background: #fff; font-size: 12px; }
    .cover { -webkit-print-color-adjust: exact; print-color-adjust: exact; padding: 32px 40px; }
    .page { padding: 24px 0; }
    h2 { -webkit-print-color-adjust: exact; print-color-adjust: exact; break-after: avoid; }
    h3 { break-after: avoid; }
    table { break-inside: avoid; }
    .new-badge { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>

<div class="cover">
  <div class="cover-logo">
    <div class="cover-logo-icon">&#x1F6E1;&#xFE0F;</div>
    <div>
      <div class="cover-logo-text">NAF Base Access Control</div>
      <div class="cover-logo-sub">Nigerian Air Force · Visitor &amp; Resident Management</div>
    </div>
  </div>
  <h1>UAT Testing Guide</h1>
  <p style="margin:0;font-size:15px;color:rgba(255,255,255,0.75);max-width:580px;">
    Step-by-step scenarios for user acceptance testing. Work through each section in order; later sections depend on data created in earlier ones.
  </p>
  <div class="cover-meta">
    <span><strong>App URL</strong>: <a href="https://naf-base-permit.vercel.app" style="color:#93c5fd;">naf-base-permit.vercel.app</a></span>
    <span><strong>Delivery date</strong>: 23 Dec 2026</span>
    <span><strong>Version</strong>: v1.2</span>
  </div>
</div>

<div class="page">

<h2><span class="sec-num">&#9658;</span> Seed Accounts: Ready to Use</h2>
<p>All passwords are <code>ChangeMe123!</code></p>

<table>
  <thead><tr><th>Role</th><th>Email</th><th>Service Number</th><th>House / Gate</th></tr></thead>
  <tbody>
    <tr><td>Admin</td><td>admin@example.com</td><td>NAF/ADMIN1</td><td>N/A</td></tr>
    <tr><td>Resident (Personnel)</td><td>resident@example.com</td><td>NAF/12345</td><td>Block B, Flat 12</td></tr>
    <tr><td>Resident (Personnel)</td><td>adeola@example.com</td><td>NAF/23456</td><td>Block C, Flat 18</td></tr>
    <tr><td>Resident (Civilian)</td><td>fatima@example.com</td><td><em>email only</em></td><td>Block A, Flat 06</td></tr>
  </tbody>
</table>

<blockquote><p>Gates are accessed via gate credentials (not individual guard accounts). Set credentials and pair devices via <strong>Admin &rarr; Gates</strong> (see Section 1.6b).</p></blockquote>

<p><strong>Gate login credentials</strong> (set by admin; see Section 1.6b):</p>
<table>
  <thead><tr><th>Gate</th><th>Username</th><th>Password</th></tr></thead>
  <tbody>
    <tr><td>Main Base Gate</td><td>main-gate</td><td><em>set during test</em></td></tr>
    <tr><td>ATC Gate</td><td>atc-gate</td><td><em>set during test</em></td></tr>
    <tr><td>AFIT Back Gate</td><td>afit-back-gate</td><td><em>set during test</em></td></tr>
  </tbody>
</table>

<blockquote><p><strong>Tip:</strong> Open each role in a separate browser profile (or use Incognito for the second one) so you don't have to keep logging out.</p></blockquote>

<h2><span class="sec-num">1</span> Admin: Account Management</h2>

<h3>1.1 Create a single PERSONNEL account</h3>
<p><strong>Email is optional for PERSONNEL.</strong> Military personnel log in with their service number; email is only needed if you want to add one.</p>
<ol>
  <li>Log in as <strong>admin@example.com</strong></li>
  <li>Go to <strong>Users &amp; Accounts &rarr; Create Account</strong></li>
  <li>Fill in: Full name: <code>Bello Musa</code> &middot; Email: <em>(leave blank)</em> &middot; Role: <code>Resident</code> &middot; User type: <code>Personnel</code> &middot; Service number: <code>NAF/99001</code> &middot; House: <code>Block G, Flat 01</code> &middot; Phone: <code>08099990001</code></li>
  <li>&#x2705; Email field shows <strong>"(optional)"</strong> label when User type is Personnel</li>
  <li>Click <strong>Create account</strong></li>
  <li>&#x2705; Green credentials banner appears; temp password = service number (<code>NAF/99001</code>)</li>
  <li>Open a new Incognito tab &rarr; log in with service number <code>NAF/99001</code> and that temp password</li>
  <li>&#x2705; Redirected to <code>/change-password</code> (forced change screen, NOT the dashboard)</li>
  <li>Set a new password (e.g. <code>Test1234!</code>) &rarr; submit</li>
  <li>&#x2705; Redirected to resident dashboard</li>
</ol>

<h3>1.2 Create a single CIVILIAN account</h3>
<p><strong>Email is required for CIVILIAN.</strong> The temp password is the part of the email before <code>@</code>.</p>
<ol>
  <li>Still as admin &rarr; <strong>Create Account</strong></li>
  <li>Fill in: Full name: <code>Ngozi Eze</code> &middot; Email: <code>ngozi.eze@naftest.com</code> &middot; User type: <code>Civilian</code> &middot; House: <code>Block H, Flat 05</code> &middot; Phone: <code>08099990002</code></li>
  <li>&#x2705; No service number field visible for Civilian type</li>
  <li>Click <strong>Create account</strong> &rarr; &#x2705; Credentials banner appears with temp password <code>ngozi.eze</code></li>
  <li>Log in as Ngozi in Incognito &rarr; &#x2705; forced password change appears</li>
</ol>

<blockquote>
  <p><strong>Temp password summary:</strong><br/>
  &bull; <strong>PERSONNEL</strong>: temp password = service number (e.g. <code>NAF/99001</code>). Login uses service number, not email.<br/>
  &bull; <strong>CIVILIAN</strong>: temp password = email prefix before <code>@</code> (e.g. email <code>ngozi.eze@naftest.com</code> &rarr; password <code>ngozi.eze</code>). Login uses email.</p>
</blockquote>

<h3>1.3 Bulk import (2 Personnel + 1 Civilian) <span class="new-badge">updated</span></h3>
<ol>
  <li>Admin &rarr; <strong>Users &amp; Accounts &rarr; Bulk Import</strong></li>
  <li>Click <strong>&#x2B07; Download CSV Template</strong> &rarr; confirm headers: <code>fullName, email, houseNumber, phone, userType, serviceNumber, maritalStatus, numDependants</code></li>
  <li>&#x2705; The file picker is a <strong>drag-and-drop zone</strong>: drag a CSV or Excel file onto it, or click to browse</li>
  <li>&#x2705; Selected file name appears inside the zone once a file is chosen</li>
  <li>Prepare a CSV with 2 PERSONNEL rows (email column blank) and 1 CIVILIAN row (email required)</li>
  <li>Drop or select the file &rarr; click <strong>Import</strong></li>
  <li>&#x2705; "3 accounts created" success message with all three temp passwords</li>
  <li>&#x2705; PERSONNEL temp password = their service number; CIVILIAN temp password = email prefix</li>
  <li>&#x2705; Taiwo Adebayo, Chukwuemeka Obi, Grace Nwosu all appear in All Accounts</li>
</ol>
<blockquote>
  <p><strong>Email rules for bulk import:</strong> <code>email</code> is <strong>required</strong> for CIVILIAN rows and <strong>optional</strong> for PERSONNEL rows. Rows violating this are skipped and listed in the failure report.</p>
  <p><strong>Performance:</strong> The import validates all rows first, checks duplicates in two queries, hashes passwords in parallel, then inserts everything in a single database transaction. Batches of 400+ rows typically complete in under 15 seconds.</p>
</blockquote>

<h3>1.4 Deactivate and reactivate an account</h3>
<ol>
  <li>Find <strong>Grace Nwosu</strong> in the users list</li>
  <li>Click <strong>&hellip;</strong> (actions menu) &rarr; <strong>Deactivate</strong> &rarr; confirm</li>
  <li>&#x2705; Status changes to "Inactive"</li>
  <li>Try logging in as Grace in Incognito &rarr; &#x2705; login rejected</li>
  <li>Back in admin &rarr; click <strong>&hellip;</strong> &rarr; <strong>Activate</strong> &rarr; confirm &rarr; &#x2705; Grace can log in again</li>
</ol>

<h3>1.5 Reset password</h3>
<ol>
  <li>Find <strong>Ibrahim Musa</strong> (resident@example.com) in the user list</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Reset password</strong> &rarr; confirm</li>
  <li>&#x2705; Credentials banner shows new temp password</li>
  <li>Log in as Ibrahim &rarr; &#x2705; forced change screen &rarr; set new password (e.g. <code>Test5678!</code>)</li>
</ol>

<h3>1.6a Gate management (create / rename / deactivate)</h3>
<ol>
  <li>Admin &rarr; <strong>Gates &rarr; Add gate</strong> &middot; Name: <code>Test Gate</code> &middot; Description: <code>Temporary test gate</code> &rarr; Save</li>
  <li>&#x2705; Appears in list</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Edit</strong> &rarr; rename to <code>Rear Gate</code> &rarr; save &rarr; &#x2705; name updates</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Deactivate</strong> &rarr; &#x2705; status shows inactive</li>
  <li>&#x2705; The deactivated gate retains any existing device pairing; deactivating does <strong>not</strong> clear device binding</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Activate</strong> &rarr; &#x2705; gate reactivates</li>
</ol>

<h3>1.6b Set gate credentials and pair a device <span class="new-badge">updated</span></h3>
<p>Each physical gate tablet has its own shared credentials bound to that specific device.</p>

<div class="step-block">
  <strong>Step A: Set credentials</strong>
  <ol>
    <li>Admin &rarr; <strong>Gates</strong> &rarr; find <strong>Main Base Gate</strong> &rarr; click <strong>&hellip;</strong> &rarr; <strong>Set credentials</strong></li>
    <li>Enter: Username <code>main-gate</code> &middot; Password <code>GatePass1!</code></li>
    <li>Use the <strong>eye icon</strong> to toggle password visibility &rarr; confirm show/hide works</li>
    <li>Click <strong>Save</strong> &rarr; &#x2705; "Credentials saved" toast</li>
  </ol>
</div>

<div class="step-block">
  <strong>Step B: Pair the device</strong>
  <ol>
    <li>Click <strong>&hellip;</strong> &rarr; <strong>Pair device</strong> next to Main Base Gate</li>
    <li>&#x2705; Dialog shows both a <strong>setup URL</strong> and a <strong>QR code</strong> for pairing</li>
    <li>Copy the URL &rarr; open it in a <strong>new browser tab</strong> (simulates opening on the gate tablet)</li>
    <li>&#x2705; Green success page: "Device paired successfully. This device is now registered for Main Base Gate"</li>
    <li>&#x2705; Table row shows a green <strong>Paired</strong> badge and the <strong>date/time</strong> the device was paired</li>
    <li>&#x2705; Hovering over the paired date shows the full timestamp</li>
  </ol>
</div>

<div class="step-block">
  <strong>Step C: Verify re-pair is blocked</strong>
  <ol>
    <li>Back on the Gates page &rarr; click <strong>&hellip;</strong> next to Main Base Gate</li>
    <li>&#x2705; The <strong>Pair device</strong> option is not available (a device is already paired)</li>
    <li>Only <strong>Reset pairing</strong> is available (a separate, explicit destructive action)</li>
  </ol>
</div>

<div class="step-block">
  <strong>Step D: Log in as a gate</strong>
  <ol>
    <li>In the same tab where you paired the device (Step B), navigate to <code>/login</code></li>
    <li>Enter username: <code>main-gate</code> &middot; password: <code>GatePass1!</code> &rarr; Sign in</li>
    <li>&#x2705; Taken directly to the guard scanner screen (no sidebar; gate layout)</li>
    <li>&#x2705; Top bar shows the gate name: <strong>Main Base Gate</strong></li>
    <li>&#x2705; QR scanner and permit search box are both visible</li>
  </ol>
</div>

<div class="step-block">
  <strong>Step E: Verify device binding (security check)</strong>
  <ol>
    <li>Open an <strong>Incognito window</strong> (a device that was never paired)</li>
    <li>Try logging in with <code>main-gate</code> / <code>GatePass1!</code></li>
    <li>&#x2705; Login fails: "This device is not registered for this gate."</li>
  </ol>
</div>

<div class="step-block">
  <strong>Step F: Reset pairing <span class="new-badge">new</span></strong>
  <ol>
    <li>Admin &rarr; <strong>Gates</strong> &rarr; click <strong>&hellip;</strong> &rarr; <strong>Reset pairing</strong></li>
    <li>&#x2705; Confirmation dialog: "Reset device pairing for Main Base Gate?"</li>
    <li>Confirm &rarr; &#x2705; Paired badge disappears; date column is blank</li>
    <li>&#x2705; "Pair device" option is available again in the dropdown</li>
    <li>Gate credentials (username/password) are <strong>not</strong> affected; only the device binding is removed</li>
    <li>Try logging in as <code>main-gate</code> from the previously-paired device &rarr; &#x2705; login rejected</li>
  </ol>
</div>

<h3>1.6c Gate activity log <span class="new-badge">new</span></h3>
<p>Each gate has a full audit trail showing every entry, exit, and denial in chronological order.</p>
<ol>
  <li>Admin &rarr; <strong>Gates</strong> &rarr; click the <strong>name</strong> of Main Base Gate</li>
  <li>&#x2705; Per-gate activity page loads with:
    <ul>
      <li><strong>Summary cards</strong>: Entries today &middot; Currently inside &middot; Exits today &middot; Denied today</li>
      <li><strong>Date range filter</strong> (defaults to today)</li>
    </ul>
  </li>
  <li>&#x2705; Events are grouped by date, each showing time, event type (ENTRY / EXIT / DENIED / DEP_ENTRY / DEP_EXIT), person name, and actor</li>
  <li>Change the date range to cover the last 7 days &rarr; &#x2705; historical events appear</li>
  <li>&#x2705; Click <strong>Export CSV</strong> &rarr; CSV downloads with all events in the selected range</li>
  <li>&#x2705; Event badges are colour-coded: green for entry, blue for exit, red for denied</li>
</ol>

<h3>1.7 Dashboard stats</h3>
<ol>
  <li>Admin &rarr; <strong>Dashboard</strong></li>
  <li>&#x2705; All stat cards render: Visitors today, Currently inside, Active permits, Entries today, Exits today, Expected today, Cancelled permits</li>
  <li>All numbers are numeric (not NaN or error)</li>
</ol>

<h3>1.8 Audit log</h3>
<ol>
  <li>Admin &rarr; <strong>Audit Log</strong></li>
  <li>&#x2705; Entries show for actions performed: <code>CREATE_USER</code>, <code>BULK_CREATE_USERS</code>, <code>SET_GATE_CREDENTIALS</code>, <code>PAIR_GATE_DEVICE</code>, etc.</li>
  <li>Each row shows actor name, action type, and timestamp</li>
</ol>

<h3>1.9 Export CSV</h3>
<ol>
  <li>Admin &rarr; <strong>Permit Monitoring</strong> &rarr; click <strong>Export CSV</strong></li>
  <li>&#x2705; CSV file downloads named <code>permits-*.csv</code>; open in Excel and confirm rows/headers</li>
</ol>

<h3>1.10 Permit rules</h3>
<ol>
  <li>Admin &rarr; <strong>Permit Rules</strong></li>
  <li>&#x2705; Current rule shows: max free days (30), charge per day (&#x20A6;500), currency (NGN)</li>
  <li>Change max free days to <code>5</code> &rarr; save <em>(we test this in Section 2.5)</em></li>
  <li>Change it back to <code>30</code> after testing</li>
</ol>

<h3>1.11 Dependent pass actions dropdown <span class="new-badge">new</span></h3>
<ol>
  <li>Admin &rarr; <strong>Dependent Passes</strong></li>
  <li>For a <strong>PENDING</strong> dependent: click <strong>&hellip;</strong> &rarr; &#x2705; shows <strong>Approve</strong></li>
  <li>For an <strong>ACTIVE</strong> dependent: click <strong>&hellip;</strong> &rarr; &#x2705; shows <strong>Renew</strong> and <strong>Revoke</strong></li>
  <li>For an <strong>EXPIRED</strong> dependent: click <strong>&hellip;</strong> &rarr; &#x2705; shows <strong>Renew</strong> only</li>
  <li>For a <strong>REVOKED</strong> dependent: &#x2705; no <strong>&hellip;</strong> menu at all; there are no available actions</li>
</ol>

<h2><span class="sec-num">2</span> Resident: Permit Management</h2>

<h3>2.1 Create a simple visitor permit</h3>
<ol>
  <li>Log in as <strong>resident@example.com</strong></li>
  <li>Click <strong>New Permit</strong> in sidebar &rarr; fill in: Visitor: <code>John Okafor</code> &middot; Phone: <code>08055550001</code> &middot; Purpose: <code>Personal visit</code> &middot; Date: today &middot; Times: <code>09:00&ndash;17:00</code></li>
  <li>Click <strong>Create approved permit</strong></li>
  <li>&#x2705; Permit number in format <code>EST-YYYYMMDD-XXXXXX</code></li>
  <li>&#x2705; QR code visible &middot; Status badge: <strong>APPROVED</strong></li>
  <li><strong>Copy the permit number</strong>; needed in Section 3</li>
</ol>

<h3>2.2 Create permit with a photo</h3>
<ol>
  <li>Create another permit: Visitor: <code>Amaka Chukwu</code> &middot; Phone: <code>08055550002</code> &middot; Purpose: <code>Church visit</code> &middot; Times: 10:00&ndash;15:00 &middot; Attach a photo</li>
  <li>&#x2705; Permit detail shows visitor photo</li>
  <li>Right-click photo &rarr; Open in new tab &rarr; &#x2705; URL starts with <code>https://res.cloudinary.com/</code></li>
</ol>

<h3>2.3 Time validation</h3>
<ol>
  <li>New Permit &rarr; set arrival: <code>17:00</code>, departure: <code>09:00</code></li>
  <li>&#x2705; Error: "Start time must be before end time"; the form does NOT submit</li>
</ol>

<h3>2.4 Cancel a permit</h3>
<ol>
  <li>Create a future permit (visit date = tomorrow) &rarr; on the detail page &rarr; click <strong>Cancel permit</strong></li>
  <li>&#x2705; Status changes to CANCELLED</li>
  <li>Try using this number on the guard screen &rarr; &#x2705; shows CANCELLED badge</li>
</ol>

<h3>2.5 Extended (multi-day) permit with charge</h3>
<ol>
  <li>Admin must have changed max free days to <code>5</code> (from step 1.10)</li>
  <li>New Permit &rarr; tick <strong>Multi-day permit</strong> &rarr; start: today, end: 10 days from now</li>
  <li>&#x2705; Amber warning: "Extended permit: charge applies"</li>
  <li>&#x2705; Submit disabled until acknowledgement checkbox is ticked</li>
  <li>Tick checkbox &rarr; submit &rarr; &#x2705; permit created &middot; Reset max free days to 30 in admin</li>
</ol>

<h3>2.6 Resident dashboard</h3>
<ol>
  <li>Go to <code>/resident</code></li>
  <li>&#x2705; "New Permit" shortcut visible &middot; stat cards show &middot; clicking shortcut navigates to <code>/resident/permits/new</code></li>
</ol>

<h2><span class="sec-num">3</span> Gate: Permit Verification &amp; Entry</h2>

<blockquote><p>The scanner screen is accessed <strong>only via gate credentials on a paired device</strong> (Section 1.6b). There are no individual guard accounts; the gate itself is the authenticated actor.</p></blockquote>

<h3>3.1 Verify a valid permit by number</h3>
<ol>
  <li>Log in using gate credentials on the paired device</li>
  <li>In the <strong>Permit Number / QR Token</strong> field, type the permit number from Section 2.1</li>
  <li>Click <strong>Verify permit</strong></li>
  <li>&#x2705; VALID badge (green) &middot; visitor name, resident, house number, purpose, date, times all shown</li>
  <li>&#x2705; <strong>Grant Entry</strong> and <strong>Deny Entry</strong> buttons appear</li>
</ol>

<h3>3.2 Grant entry</h3>
<ol>
  <li>Click <strong>Grant Entry</strong> &rarr; &#x2705; "Entry granted" confirmation</li>
  <li>Verify the same permit again &rarr; &#x2705; shows ALREADY USED or INSIDE badge &middot; Grant Entry gone</li>
</ol>

<h3>3.3 Deny entry with reason</h3>
<ol>
  <li>Create a fresh permit as resident &rarr; back to gate screen &rarr; verify it &rarr; click <strong>Deny Entry</strong></li>
  <li>&#x2705; Reason text box appears &middot; type: <code>Visitor could not provide valid ID</code> &rarr; Confirm Denial</li>
  <li>&#x2705; DENIED confirmation shown</li>
</ol>

<h3>3.4 Record exit</h3>
<ol>
  <li>Verify the INSIDE permit from 3.2 &rarr; &#x2705; <strong>Mark Exit</strong> button appears</li>
  <li>Click <strong>Mark Exit</strong> &rarr; &#x2705; Exit recorded</li>
  <li>As resident, check permit detail &rarr; &#x2705; exit time is shown</li>
</ol>

<h3>3.5 Scan a QR code <span class="new-badge">new</span></h3>
<ol>
  <li>On the gate screen, tap the QR scanner viewfinder</li>
  <li>Hold the resident's permit QR (from <code>/resident/permits/[id]</code> or the shared pass image) up to the camera</li>
  <li>&#x2705; Scanner auto-reads the QR &rarr; permit details appear without typing anything</li>
  <li>&#x2705; Overlay shows "QR captured" and a <strong>Scan next</strong> button to clear for the next visitor</li>
</ol>

<h3>3.6 Unknown permit number</h3>
<ol>
  <li>Type <code>EST-00000000-ZZZZZZ</code> &rarr; Click Verify &rarr; &#x2705; NOT FOUND badge</li>
</ol>

<h3>3.7 Gate dashboard stats</h3>
<ol>
  <li>&#x2705; "Currently inside", "Expected today", and "Entries today" counters visible</li>
  <li>After granting entry in 3.2 &rarr; entries count should have incremented</li>
</ol>

<h3>3.8 Search by visitor name</h3>
<ol>
  <li>Gate screen &rarr; search box &rarr; type <code>Amaka</code></li>
  <li>&#x2705; Amaka Chukwu's permit appears in results</li>
</ol>

<h2><span class="sec-num">4</span> Dependent Pass System (Base Residents)</h2>

<h3>4.1 Resident registers a dependent</h3>
<ol>
  <li>Log in as <strong>resident@example.com</strong> &rarr; Sidebar &rarr; <strong>Base Residents &rarr; Register resident</strong></li>
  <li>Full name: <code>Hauwa Ibrahim</code> &middot; Phone: <code>08077770001</code> &middot; Relationship: <code>Spouse</code> &middot; Photo: attach any photo</li>
  <li>&#x2705; Hauwa appears with <strong>Pending approval</strong> badge</li>
</ol>

<h3>4.2 Admin approves the dependent</h3>
<ol>
  <li>Admin &rarr; <strong>Dependent Passes</strong> &rarr; Hauwa shows under Pending tab</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Approve</strong> &middot; start date: today &middot; end date: 90 days from now &rarr; Confirm</li>
  <li>&#x2705; Status: ACTIVE &middot; pass number: <code>DEP-YYYYMMDD-XXXXXX</code></li>
</ol>

<h3>4.3 Gate uses clearance list</h3>
<ol>
  <li>Log in as gate &rarr; scroll to <strong>Clearance List</strong> section &rarr; search: <code>Hauwa</code></li>
  <li>&#x2705; Card shows: photo, name, relationship (Spouse), resident name, house number, pass number, validity, ACTIVE PASS badge</li>
  <li>Click <strong>Log Entry</strong> &rarr; &#x2705; Entry logged &middot; card shows &#x2713; Currently inside + Record Exit button</li>
</ol>

<h3>4.4 Record dependent exit</h3>
<ol>
  <li>Click <strong>Record Exit</strong> &rarr; &#x2705; Exit recorded</li>
  <li>Card shows last entry date (not "currently inside") &middot; <strong>Log Entry</strong> available again</li>
</ol>

<h3>4.5 Admin revokes a dependent pass</h3>
<ol>
  <li>Admin &rarr; Dependent Passes &rarr; Hauwa &rarr; click <strong>&hellip;</strong> &rarr; <strong>Revoke</strong> &rarr; confirm</li>
  <li>&#x2705; Status: REVOKED &middot; &#x2705; <strong>&hellip;</strong> menu disappears (no actions available on revoked pass)</li>
  <li>Gate searches for Hauwa &rarr; REVOKED badge &rarr; no Log Entry button</li>
</ol>

<h3>4.6 Renew an expired dependent pass <span class="new-badge">new</span></h3>
<ol>
  <li>Admin &rarr; Dependent Passes &rarr; find a dependent with status <strong>EXPIRED</strong></li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Renew</strong> &middot; set new end date 90 days from today &rarr; Confirm</li>
  <li>&#x2705; Status returns to ACTIVE</li>
</ol>

<h3>4.7 Nightly auto-expiry <span class="new-badge">new</span></h3>
<p>Every day at <strong>23:59</strong>, the system automatically sets any dependent pass whose end date has passed to <code>EXPIRED</code>. No manual action is needed.</p>
<ol>
  <li>Admin &rarr; Dependent Passes &rarr; find an ACTIVE pass with an end date in the past (or set one to yesterday to simulate)</li>
  <li>&#x2705; The next morning, that pass shows <strong>EXPIRED</strong> status</li>
  <li>&#x2705; Admin can then click <strong>&hellip;</strong> &rarr; <strong>Renew</strong> to issue a new validity period</li>
</ol>
<blockquote><p><strong>For immediate testing:</strong> Trigger <code>GET /api/cron/expire-dependents</code> with the <code>CRON_SECRET</code> Authorization header; it expires eligible passes immediately without waiting for midnight.</p></blockquote>

<h3>4.8 Download and share a dependent pass image <span class="new-badge">new</span></h3>
<ol>
  <li>Resident &rarr; <strong>Base Residents</strong> &rarr; find an ACTIVE dependent</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Share Pass</strong> &rarr; &#x2705; OS share sheet opens with the pass image (PNG)</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Download Pass</strong> &rarr; &#x2705; PNG file saves to device</li>
</ol>

<h2><span class="sec-num">5</span> Household Member (Spouse invites her own visitors)</h2>

<h3>5.1 Resident creates a household account for spouse</h3>
<ol>
  <li>Log in as <strong>adeola@example.com</strong> &rarr; Sidebar &rarr; <strong>My Household &rarr; Add household member</strong></li>
  <li>Full name: <code>Funmi Johnson</code> &middot; Email: <code>funmi.johnson@naftest.com</code> &middot; Phone: <code>08066660001</code> &middot; Relationship: <code>Spouse</code> &rarr; Create account</li>
  <li>&#x2705; Credentials banner shows Funmi's email + temp password &middot; House: Block C, Flat 18</li>
</ol>

<h3>5.2 Spouse logs in and creates her own permit</h3>
<ol>
  <li>Incognito &rarr; log in as <code>funmi.johnson@naftest.com</code> &rarr; forced change &rarr; set password</li>
  <li>Create permit: Visitor: <code>Pastor James Adeyemi</code> &middot; Phone: <code>08044440001</code> &middot; Purpose: <code>Church fellowship</code> &middot; Date: today &middot; Times: 14:00&ndash;18:00</li>
  <li>&#x2705; Permit shows "Funmi Johnson, Block C, Flat 18" as the resident</li>
  <li>Gate verifies it &rarr; &#x2705; VALID</li>
</ol>

<h3>5.3 Admin can see household linkage</h3>
<ol>
  <li>Admin &rarr; Users &amp; Accounts &rarr; find Funmi Johnson</li>
  <li>&#x2705; Amber note: <strong>"Household &middot; Adeola Johnson"</strong></li>
</ol>

<h3>5.4 Household member management via &hellip; menu <span class="new-badge">new</span></h3>
<ol>
  <li>Log in as Adeola &rarr; <strong>My Household</strong></li>
  <li>Click <strong>&hellip;</strong> next to Funmi Johnson</li>
  <li>&#x2705; Dropdown shows: <strong>Edit</strong>, <strong>Reset credentials</strong> (if first login pending), <strong>Deactivate</strong></li>
  <li>Click <strong>Edit</strong> &rarr; update phone number &rarr; &#x2705; saves correctly</li>
  <li>Click <strong>&hellip;</strong> &rarr; <strong>Deactivate</strong> &rarr; confirm &rarr; &#x2705; Funmi's status: Inactive &middot; login rejected</li>
</ol>

<h3>5.5 Resident updates their own profile <span class="new-badge">new</span></h3>
<p>Residents can now edit their own full name, email address, phone number, marital status, and number of dependants directly from the <strong>My Household</strong> page.</p>
<ol>
  <li>Log in as <strong>resident@example.com</strong> &rarr; Sidebar &rarr; <strong>My Household</strong></li>
  <li>&#x2705; A <strong>My Profile</strong> card is displayed with tiles showing: Name, Email, Phone, Marital Status, Dependants, and House Number</li>
  <li>Click the <strong>Edit profile</strong> button (pencil icon) on the My Profile card</li>
  <li>&#x2705; Edit dialog opens with fields: Full name (required), Email (optional), Phone, Marital Status, No. of Dependants</li>
  <li>Update <strong>Full name</strong> to <code>Ibrahim Musa Updated</code> and <strong>Email</strong> to <code>ibrahim.new@naftest.com</code> &rarr; click <strong>Save changes</strong></li>
  <li>&#x2705; Profile card updates immediately; name reflects in the top bar on next navigation</li>
  <li>Update <strong>Phone</strong> to <code>08011112222</code> and <strong>Marital Status</strong> to <code>Married</code> &rarr; &#x2705; Saves correctly</li>
</ol>

<h2><span class="sec-num">6</span> Offline &amp; PWA</h2>

<h3>6.1 Manifest and service worker</h3>
<ol>
  <li>Chrome &rarr; DevTools (F12) &rarr; <strong>Application &rarr; Manifest</strong></li>
  <li>&#x2705; App name: <strong>NAF Base Permit</strong> &middot; Icons (192px and 512px) &middot; Theme colour: navy &middot; Display: standalone</li>
  <li>&#x2705; App icon shows <strong>"NAF"</strong> in large white text and <strong>"BASE PERMIT"</strong> in smaller white text on a navy background</li>
  <li>&rarr; <strong>Service Workers</strong> &rarr; &#x2705; sw.js is "activated and running"</li>
</ol>

<h3>6.2 Offline shell</h3>
<ol>
  <li>Visit <code>/login</code> &rarr; DevTools &rarr; Network &rarr; check <strong>Offline</strong> &rarr; hard refresh</li>
  <li>&#x2705; Login page still renders (not a browser error screen)</li>
</ol>

<h3>6.3 Offline banner (no false positive on mobile) <span class="new-badge">updated</span></h3>
<ol>
  <li>Log in as a resident on a <strong>mobile phone with active internet</strong></li>
  <li>&#x2705; No offline banner should appear; the banner must NOT fire on a connected device</li>
  <li>Put the phone in Airplane Mode &rarr; &#x2705; Amber "You are offline" banner appears</li>
  <li>Turn Airplane Mode off &rarr; &#x2705; banner disappears</li>
</ol>
<blockquote><p><strong>Previous bug (now fixed):</strong> The offline banner was falsely triggering on mobile PWA even with a live connection. It now only activates on a real <code>offline</code> browser event.</p></blockquote>

<h3>6.4 Offline gate scanning <span class="new-badge">new</span></h3>
<p>Gate devices can verify permits and queue entry/exit/denial actions while offline. Actions sync automatically when the connection returns.</p>

<div class="step-block">
  <strong>How it works</strong>
  <ol>
    <li>When the gate screen loads (while online), the app silently downloads today's and tomorrow's approved permits into the device's local storage (IndexedDB). This takes a second in the background.</li>
    <li>If the network drops, scanning a permit number still shows the permit details with a yellow <strong>CACHED</strong> badge and an amber offline notice.</li>
    <li><strong>Grant Entry</strong>, <strong>Mark Exit</strong>, and <strong>Deny Entry</strong> all still work offline &mdash; actions are queued and show <code>(queued)</code> next to the button label.</li>
    <li>An amber banner at the top shows the queue count: <em>"2 actions queued &mdash; will sync when back online."</em></li>
    <li>When the connection returns, the queue flushes automatically. A <strong>Sync now</strong> button is also available for manual flush.</li>
  </ol>
</div>

<div class="step-block">
  <strong>Test steps (DevTools)</strong>
  <ol>
    <li>Log in as the gate on the paired device &rarr; gate screen loads and seeds the permit cache</li>
    <li>Chrome DevTools (F12) &rarr; Network &rarr; tick <strong>Offline</strong></li>
    <li>Type today's permit number &rarr; &#x2705; CACHED badge appears &middot; permit details visible</li>
    <li>Click <strong>Grant Entry</strong> &rarr; &#x2705; "(queued)" suffix on button &middot; amber queue banner appears</li>
    <li>Untick Offline &rarr; &#x2705; "1 queued action synced successfully" toast fires automatically</li>
  </ol>
</div>

<blockquote>
  <p><strong>Limitations:</strong> The cache is seeded on page load. If the gate screen was never opened while online, there is no local cache and scans will show NO CONNECTION. Dependent clearance-list entry/exit (the bottom panel) requires a live connection and cannot be queued offline.</p>
</blockquote>

<h2><span class="sec-num">7</span> Notifications</h2>

<h3>7.1 In-app notification on visitor entry</h3>
<ol>
  <li>Log in as <strong>resident@example.com</strong> (keep tab open)</li>
  <li>Create a new permit for today</li>
  <li>On the <strong>gate screen</strong> (different tab/browser), verify and grant entry for that permit</li>
  <li>Back on resident tab &rarr; check notifications (bell icon or <code>/resident/notifications</code>)</li>
  <li>&#x2705; Notification: "Your visitor [name] has arrived at [Gate] at [HH:MM]"</li>
</ol>

<h2><span class="sec-num">&#9658;</span> Quick Pre-Delivery Checklist</h2>
<p>Run through each of these in the final 15 minutes before handover:</p>

<ul class="task-list">
  <li><input type="checkbox" /> <span>Can log in as Admin and Resident with seed credentials</span></li>
  <li><input type="checkbox" /> <span>Admin can create a user and see temp password</span></li>
  <li><input type="checkbox" /> <span>Resident can create a permit and see QR code</span></li>
  <li><input type="checkbox" /> <span>Gate can verify a permit number and grant entry</span></li>
  <li><input type="checkbox" /> <span>Gate can record exit</span></li>
  <li><input type="checkbox" /> <span>Dependent pass: resident registers &rarr; admin approves &rarr; gate uses clearance list</span></li>
  <li><input type="checkbox" /> <span>Household: resident adds family member &rarr; family member can create permits</span></li>
  <li><input type="checkbox" /> <span>Offline banner appears when network is cut (NOT before)</span></li>
  <li><input type="checkbox" /> <span>Admin audit log shows SET_GATE_CREDENTIALS and PAIR_GATE_DEVICE actions</span></li>
  <li><input type="checkbox" /> <span>Admin can set gate credentials and generate a setup URL + QR code</span></li>
  <li><input type="checkbox" /> <span>Opening the setup URL on a device pairs it; table shows paired date and time</span></li>
  <li><input type="checkbox" /> <span>Gate login works on the paired device and lands on the scanner screen</span></li>
  <li><input type="checkbox" /> <span>Gate login is rejected on an unpaired device</span></li>
  <li><input type="checkbox" /> <span>Deactivating a gate does NOT clear device pairing</span></li>
  <li><input type="checkbox" /> <span>"Reset pairing" clears device binding and blocks further logins from that device</span></li>
  <li><input type="checkbox" /> <span>Gate activity log shows entries, exits, and denials with timestamps</span></li>
  <li><input type="checkbox" /> <span>Gate activity log CSV export downloads correctly</span></li>
  <li><input type="checkbox" /> <span>&hellip; (actions) dropdown works in: Admin Users, Admin Dependents, Resident Base Residents, My Household, Admin Gates</span></li>
  <li><input type="checkbox" /> <span>Revoked dependents have no &hellip; menu (no actions available)</span></li>
  <li><input type="checkbox" /> <span>Nightly cron expires active dependents past their end date at 23:59</span></li>
  <li><input type="checkbox" /> <span>Bulk import drag-and-drop zone accepts file and shows file name before importing</span></li>
  <li><input type="checkbox" /> <span>PERSONNEL bulk import row with blank email imports successfully (no "email required" error)</span></li>
  <li><input type="checkbox" /> <span>Resident can edit their own full name and email from My Household &rarr; Edit profile</span></li>
  <li><input type="checkbox" /> <span>PWA app icon displays "NAF" and "BASE PERMIT" text (not initials)</span></li>
  <li><input type="checkbox" /> <span>Gate screen loads permit cache silently on first open (no visible loader)</span></li>
  <li><input type="checkbox" /> <span>Gate can verify a permit while offline (DevTools &rarr; Offline) and sees CACHED badge</span></li>
  <li><input type="checkbox" /> <span>Grant Entry while offline queues the action and shows amber sync banner</span></li>
  <li><input type="checkbox" /> <span>Coming back online flushes the queue automatically with a success toast</span></li>
  <li><input type="checkbox" /> <span>PERSONNEL temp password = service number; CIVILIAN temp password = email prefix before @</span></li>
  <li><input type="checkbox" /> <span>No red errors in browser console on any page</span></li>
</ul>

<h2><span class="sec-num">&#9658;</span> Common Issues &amp; Fixes</h2>

<table>
  <thead><tr><th>Issue</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Login rejected with correct credentials</td><td>Account may be deactivated; check admin Users list</td></tr>
    <tr><td>"Start time must be before end time" error</td><td>Swap the arrival/departure times</td></tr>
    <tr><td>Photo not uploading</td><td>Check internet connection; Cloudinary upload requires network</td></tr>
    <tr><td>QR code not visible</td><td>Try hard refresh; it renders client-side</td></tr>
    <tr><td>Clearance list shows no results</td><td>Dependent pass status must be ACTIVE (admin must approve first)</td></tr>
    <tr><td>Household member can't log in</td><td>Check if deactivated in My Household page</td></tr>
    <tr><td>Extended permit button stays disabled</td><td>Tick the charge acknowledgement checkbox first</td></tr>
    <tr><td>Gate login rejected: "device not registered"</td><td>Admin must generate a setup URL and open it on this specific tablet first</td></tr>
    <tr><td>Gate setup URL shows "token expired or invalid"</td><td>Setup links expire after 2 hours. Admin must click "Pair device" again to generate a fresh link.</td></tr>
    <tr><td>"Pair device" option is missing / greyed out</td><td>A device is already paired. Use "Reset pairing" first to unpair the existing device.</td></tr>
    <tr><td>Gate login rejected after Reset pairing</td><td>Expected. The previously paired device is deregistered. Open the new setup URL on the new device.</td></tr>
    <tr><td>Dependent still shows ACTIVE after end date passes</td><td>The nightly cron runs at 23:59. Trigger <code>/api/cron/expire-dependents</code> manually with CRON_SECRET to test immediately.</td></tr>
    <tr><td>Scan shows only "!" with no permit details</td><td>Ensure the gate is logged in on a paired device. Log out and log back in via gate credentials on the paired device.</td></tr>
    <tr><td>"Valid email is required" when importing PERSONNEL</td><td>Leave the <code>email</code> column blank for PERSONNEL rows. Email is only required for CIVILIAN accounts.</td></tr>
    <tr><td>Bulk import takes a very long time</td><td>Import validates, hashes, and inserts in one pass; 400 rows should complete in under 15 s. If it stalls, check network connection and try a smaller batch.</td></tr>
    <tr><td>Resident name does not update after editing profile</td><td>Name in the top bar refreshes on next full page navigation. The profile card updates immediately after saving.</td></tr>
    <tr><td>Gate scans show NO CONNECTION even when offline cache should work</td><td>The cache is seeded when the gate screen first loads online. If the gate was opened while already offline, reload the page when back online to seed the cache, then go offline again.</td></tr>
    <tr><td>Queued actions not syncing after reconnecting</td><td>Tap <strong>Sync now</strong> on the amber banner. If still failing, check that the gate session has not expired (re-login if needed).</td></tr>
    <tr><td>PERSONNEL can't log in after bulk import</td><td>PERSONNEL log in with their <strong>service number</strong> (not email) and their temp password, which is also their service number. They must change it on first login.</td></tr>
  </tbody>
</table>

</div>
</body>
</html>`;
