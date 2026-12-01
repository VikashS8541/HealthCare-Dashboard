# Browser test prompt for Claude in Chrome

Copy everything below the line into Claude in Chrome. Start the app first with `npm run dev`
(it runs at http://localhost:5173; if Vite picks another port, use that).

---

You are a QA tester. Test the "Carevia" healthcare dashboard demo running at http://localhost:5173.
It is a frontend demo with fictional data. Sign-in is a demo user picker with no passwords; if a
"6-digit code" step appears, type any 6 digits (for example 123456).

Ground rules:
- Start with tabs_context_mcp and open the app in a NEW tab. Never reuse old tab ids.
- Do not trigger browser alert/confirm/prompt dialogs. The app uses its own modal dialogs only.
- The demo clock is fixed: today is Monday 30 November 2026, 10:26. This is intentional.
- For every check, record PASS or FAIL with one line of evidence (what you saw). Do not say PASS unless you
  actually saw it. If something is unclear, say so instead of guessing.
- After each section, read the browser console for errors (read_console_messages with pattern "error|warn")
  and list any you find.
- If a step fails after 2-3 attempts, stop that section, note it, and move on.
- Take a screenshot of each page at desktop width (about 1440px) and, where noted, at phone width (about 390px).

## 1. Login, roles and navigation
1. Open the app. Expected: redirected to a "Sign in to Carevia" page with a yellow demo notice.
2. Sign in as **Samir Qureshi** (Super Admin), enter any 6 digits. Expected: the "Overview" dashboard.
3. Sidebar must list: Dashboard, Appointments, Patients, Doctors, Staff and departments, Billing, Reports,
   Access and audit, Settings.
4. Click the sidebar collapse button; the sidebar should shrink to icons and expand again.
5. Sign out (icon at the bottom of the sidebar). Expected: back to login.
6. For each of these users, sign in and list which sidebar items are visible. Expected:
   - Nadia Grant (Administrator): everything except "Access and audit".
   - Dr. Helen Ellis (Doctor): Dashboard, Appointments, Patients, Doctors only.
   - Rhea Kapoor (Receptionist): Dashboard, Appointments, Patients, Doctors only.
   - Owen Castillo (Billing): Dashboard, Billing, Reports only.
7. While signed in as Owen, type /patients in the address bar. Expected: "You do not have access to this page".
8. Visit /nonexistent while signed in. Expected: "Page not found" inside the app layout.

## 2. Dashboard (sign in as Samir)
1. Four stat tiles: Patients today, Staff on shift, Open invoices, Chart access requests, each with a striped bar.
2. Charts render without overlap: Appointment trends (area chart), Collections (two lines), Visits by department
   (hatched bars). Click a different department bar; it should become the highlighted (solid) one.
3. Hover the trend chart; a dark tooltip appears.
4. Clinic schedule card: click different date circles; the time pills change. Click a time pill; it opens Appointments.
5. Lower cards appear: Upcoming appointments, Patient registrations, Recent transactions, Doctor availability, Recent activity.
6. Header: type "Petrova" in the search box; a result "Ana Petrova" appears; click it to open her record.
   Click the bell; a notification list opens (access requests, waiting room, claims, overdue invoices).
7. Phone width (390px): the sidebar is hidden, a menu button appears and opens a drawer; no horizontal page scroll.

## 3. Appointments (sign in as Rhea)
1. Four stat tiles. Day view shows "Today's schedule" with rows including Ana Petrova 09:00 (In consult).
2. Switch Day / Week / Upcoming. Week shows 7 columns; clicking a day header returns to Day view for that date.
3. Use the previous/next day buttons and the date picker; the list and tiles change. Click "Today" to return.
4. Filters: search "Petrova"; clinician filter; department filter; status filter "In consult". "Clear filters" resets.
5. Pagination: on a busy day, page 2 works and the "Showing x-y of n" text updates.
6. Click the row for **Tomas Ferreira** (Confirmed). In the details dialog click "Check in". Expected: success toast,
   status becomes "Checked in", and he appears in the Waiting room card.
7. Open another Confirmed appointment and choose "Cancel appointment". Expected: a confirmation dialog first; after
   confirming, the status is "Cancelled".
8. **Conflict prevention.** Click "New appointment" (header). Choose any patient, clinician "Dr. Helen Ellis", date
   2026-11-30, time 09:00, reason "Test". Submit. Expected: a red message saying Dr. Helen Ellis is already booked
   from 09:00 to 09:30, with suggested free times. Change the time to one of the suggested free times and submit.
   Expected: "Appointment booked".
9. Try Dr. Helen Ellis on Saturday 2026-12-05. Expected: a message that she works Mon to Thu, 08:00 to 16:00.
10. Try a past date (2026-11-01). Expected: "Choose today or a later date".
11. Open a Scheduled/Confirmed appointment and use "Reschedule" to a time that clashes. Expected: blocked. A free time works.
12. In "Open slots this afternoon", click "Book" on a slot; the form opens pre-filled.

## 4. Patients (sign in as Rhea, then Samir)
1. Patient list shows 8 per page with search, clinician/department/gender filters and Active/Archived/All pills.
2. Search by name, by MRN (for example 004218) and by phone fragment. Pagination resets to page 1 when you search.
3. "Add patient": submit empty. Expected: inline errors under each required field. Enter a future date of birth,
   a bad phone ("abc") and an invalid email; each should show its own error. Fill valid data and submit.
   Expected: toast "<name> registered" and the patient appears in the list.
4. Open Ana Petrova. As Rhea you should see only the Summary tab (no Visit notes, Prescriptions, Access).
5. Sign in as Samir and open Ana Petrova. Tabs: Summary, Visit notes, Prescriptions, Access.
   - Summary: contact details, appointment history, billing history.
   - Visit notes: "Add visit note" (validate empty submit), add a note, edit it, search notes. A demo disclaimer is shown.
   - Prescriptions: "Create prescription", add 2 medications with the "Add medication" button, remove one, save, edit it.
   - Access: "Who can open this chart" list and the Audit trail; "Grant temporary access" form (end date must be after today).
6. Edit the patient (change the phone). Archive the patient (confirmation dialog), then use the "Archived" pill to find
   and Restore them.
7. Delete: the Delete button on Ana Petrova must be disabled (she has appointments and invoices). Register a brand new
   patient, open their profile, click Delete, confirm. Expected: "Patient deleted" and you return to the list.
8. Sign in as **Dr. Helen Ellis**. The patient list must only show her own patients (not, for example, Omar Haddad).
   Open /patients/p-010 directly. Expected: a "Restricted chart" screen asking for a reason (break-glass). Enter a
   10+ character reason and continue. Then sign in as Samir and check Access and audit for a matching audit event.

## 5. Doctors, staff and departments (sign in as Samir)
1. Doctors page: cards with availability badge, today/upcoming/completed counts. Search and filters work.
   "Add doctor": validate empty submit; role is locked to Physician; a licence expiry is required.
2. Open a doctor profile: availability grid, next appointments, stats.
   - "Edit schedule": toggle Friday on, Save; the grid and "Mon to Fri" text update. Turn every day off and Save;
     expected: "Choose at least one working day".
   - Edit and Deactivate (with confirmation); then Activate again.
3. Staff and departments: 4 stat tiles, 8 department cards, directory table.
   - Click a department card: details dialog with stats and staff.
   - "Add department": name "Radiology", any head, description; submit. Then open it and delete it (confirmation dialog).
   - Open "Cardiology": the "Delete department" button must be disabled with an explanation.
   - Edit a department.
   - Directory: search, role filter, department filter, status filter, and the "Licence expiring" toggle
     (Dr. Amara Mbeki's licence expires 21 Dec 2026 and should be flagged red).
   - "Add staff member": validate empty submit (choose no working days and expect the error), then add one.
   - Open a staff member: "Mark on leave", Edit, and Deactivate/Activate.

## 6. Billing (sign in as Owen)
1. Four stat tiles, invoice table, Insurance claims panel, "Needs attention" panel.
2. Filter pills All / Overdue / Claims; search "Petrova" or "INV-20402"; status, payment method and payer filters;
   Due from/to dates; "Clear filters".
3. "Create invoice": submit empty (errors for patient and description). Choose a patient, add two line items with
   quantity and price (the total updates live), set a due date before the issue date (expected error), then fix it
   and submit. Expected: "Invoice INV-xxxxx created".
4. Open **INV-20402** (Daniel Reyes, $310, overdue).
   - "Record payment": enter 1000 (expected error that it cannot exceed the balance of 310.00), then 100.
     Status becomes "Partially paid" or stays Overdue with a reduced balance; then pay the rest. Expected: "Paid".
   - "Print" opens the browser print dialog showing the invoice without the sidebar (cancel the dialog afterwards).
   - "Edit": try lowering the total below the amount already paid; expected an error.
5. Open **INV-20407** (rejected claim). Change the claim status with the dropdown; the badge updates.
6. Open an invoice and click "Void", confirm. Status becomes Void and a "Delete" button appears; delete it (confirm).
7. "Export" downloads a CSV (confirm that a download starts).

## 7. Reports (sign in as Owen or Samir)
1. Default range is the last 90 days. Switch through all six tabs: Patient registrations, Appointments, Doctor
   performance, Departments, Revenue, Outstanding billing. Each shows a chart and a table.
2. Set From after To. Expected: an error and no crash. Fix it again.
3. "Export CSV" downloads a file for the current tab.

## 8. Access and audit (sign in as Samir)
1. Stat tiles, Role permissions table, Pending requests, Security rules, Recent audit events.
2. Pending requests: "Approve" one (it disappears, toast shown). "Decline" another.
   Approving the request from Dr. Amara Mbeki gives her temporary access to Ana Petrova's chart.
3. Audit events: filter pills All events / Denied / Exports; pagination; "Export audit log" downloads CSV.
4. Security rules: turn "Two-step sign-in" off, sign out and sign in again (no code should be asked). Turn it back on.
5. **Custom roles.** "New role" (header button): submit empty (error), then create a role "Front helper" with
   Appointments = "View only" and everything else "No access". In the table click "Preview" on that role.
   Expected: a yellow banner "Previewing the custom role", and the sidebar shows only Dashboard, Appointments and Doctors.
   Click "Exit preview"; the full sidebar returns. Delete the custom role (confirmation dialog).

## 9. Settings (sign in as Samir)
1. Click each accent preset (Green, Teal, Blue, Indigo). The whole app (buttons, badges, charts) must change colour.
2. Enter a custom hex colour such as #C2410C and Apply; try an invalid value such as "red" (expected error).
3. Change the clinic name and save; it should appear on an invoice document.
4. Reload the page. Colour and name must persist.
5. "Reset demo data" (confirmation dialog). Expected: the original data returns and you land on the app root.

## 10. General quality checks
- Keyboard: Tab through the login page and a form; focus is always visible; Escape closes dialogs; focus stays inside
  an open dialog.
- Reload on a deep link such as /patients/p-001; it should still work while signed in.
- Resize to about 768px and 390px on Dashboard, Appointments, Patients, Billing: no overlapping text, tables scroll
  horizontally inside their card, no page-level horizontal scroll.
- Check that no real-looking personal data appears and that the demo notice is on the login page.

## Final report
Give me:
1. A table: section, check, PASS/FAIL, evidence.
2. A list of every console error or warning, with the page where it happened.
3. A prioritised list of bugs (what you did, what you expected, what happened, screenshot reference).
4. Anything you could not test and why.
