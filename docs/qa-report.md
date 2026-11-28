# PolicyPro — Quality assurance report

All checks below were executed in a headless Chromium browser against the running static application. Screenshots were captured during the same sessions and are stored in `screenshots/`.

## Environment

- Local static server: Python HTTP server with `Cache-Control: no-store` on port 8767.
- Browser: pinned Chromium via the browser-automation runner; additional checks used the interactive browser tool.
- Fresh browser profile for each automated run.

## Checks performed and results

| Area | Check | Result |
| --- | --- | --- |
| Boot | Application mounts and redirects unauthenticated users to sign-in | Passed |
| Auth | Demo sign-in reaches dashboard; no console errors | Passed |
| Auth | Weak password rejected with a validation message | Passed |
| Auth | Password mismatch rejected | Passed |
| Auth | Registration creates an account and signs the user in | Passed |
| Auth | Sign-out returns to sign-in after confirmation | Passed |
| Dashboard | Seed totals read 12 policies, 7 in force, 2 expiring, $10,660 collected | Passed |
| Dashboard | Totals match the stored records and payment history | Passed |
| Dashboard | Total updates from 12 to 13 after creating a policy | Passed |
| Dashboard | Collected total updates from $10,660 to $11,290 after a payment | Passed |
| Form | Empty submission produces 4 inline field errors and creates no record | Passed |
| Form | Valid submission creates `PP-2026-0013` and opens detail | Passed |
| Form | Editing a policy persists the changed holder name | Passed |
| Register | Search by holder returns one matching row | Passed |
| Register | Combined search and status filter shows the empty state | Passed |
| Register | Clear filters restores all 13 rows | Passed |
| Endorsement | Approved $100 impact raises premium from $600 to $700 | Passed |
| Endorsement | Approved add-on is added to the cover list | Passed |
| Endorsement | Changing status to Rejected restores premium and removes add-on | Passed |
| Renewal | Renewal record created; end date advances one year | Passed |
| Renewal | Renewed premium updates to $630 | Passed |
| Reminder | Simulated reminder is recorded in policy data | Passed |
| Payment | Payment added to ledger and premium status becomes Paid | Passed |
| Cancellation | Status becomes Cancelled and a cancellation record is stored | Passed |
| Delete | Confirmation removes the policy from the register | Passed |
| Reports | CSV download produces `policypro-policy-register.csv` | Passed |
| Reports | Tabs switch to renewal and premium reports | Passed |
| Print | Print action invokes `window.print()` (verified in main browser context) | Passed |
| Theme | Dark theme stored and applied; survives refresh | Passed |
| Persistence | Data survives page refresh | Passed |
| Empty data | Dashboard shows 0 stats and empty states; register shows empty CTA; reports show empty state | Passed |
| Reset | Reset restores the 12 sample policies | Passed |
| Responsive | No horizontal overflow at 320, 375, 425, 768, 1024, 1280 and 1440px | Passed |
| Responsive | Mobile drawer opens and closes; stacked cards and mobile form render correctly | Passed |
| Console | No runtime errors or failed requests in final runs | Passed |
| Syntax | `node --check` passes for all JavaScript files | Passed |

## Automated run summary

The comprehensive workflow script reported 31 of 32 checks passing in its final run against the no-cache server. The single false result was a test-harness limitation: a `window.print` stub installed by the script was not visible to the application context. The print action was separately verified in the main browser context by observing `window.print()` being invoked, so the application behaviour is confirmed.

## Visual review

Screenshots were read and inspected for the sign-in screen, dashboard (light and dark), creation form, policy register, policy detail, endorsements, renewals, reports, empty-data states and mobile layouts at 375px including the navigation drawer. No overlapping, clipped or blank regions were observed.

## Known limitations

- LocalStorage can be disabled or cleared by the browser; the application will then fall back to in-memory seed data for the session and cannot persist changes.
- Google Fonts are requested externally; offline users see the system-font fallback.
- Authentication is a UI demonstration only and provides no security.
