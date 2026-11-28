# PolicyPro — Insurance Policy Management System

**Task:** WD-INS-003 · **Student code:** DAS-INS-003 · **Company:** Data Alcott Systems

PolicyPro is a responsive, browser-based insurance policy administration system. It covers the full policy lifecycle — creation, endorsement, renewal, cancellation, premium tracking and reporting — from a single, consistent interface. All records are fictional demonstration data stored locally in the browser.

> **Demonstration notice:** This is a frontend-only project. Authentication, payments, reminders and all records are simulated. There is no backend, no database, no real payment processing and no email delivery. Client-side credentials are stored in plain text in LocalStorage and must never be reused for a real account.

---

## Technology stack

| Layer | Technology |
| --- | --- |
| Markup | HTML5, semantic elements |
| Styling | CSS3 with custom properties, grid/flex layout, responsive breakpoints |
| Logic | Vanilla JavaScript (ES modules), arrays and objects |
| Persistence | Browser LocalStorage |
| Charts | Dependency-free inline SVG/CSS charts |
| Fonts | DM Sans (body), Manrope (headings), with system-font fallback |
| Build step | None — static files only |

No framework, bundler, backend or database is required.

---

## Folder structure

```
policypro/
├── index.html                 # Application shell and module entry point
├── css/
│   └── styles.css             # Design tokens, components, responsive and print styles
├── js/
│   ├── app.js                 # Hash router, shell rendering, global controls
│   ├── constants.js           # Shared vocabularies and display metadata
│   ├── utils.js               # Formatting, dates, validation, escaping, CSV helpers
│   ├── seed.js                # Fictional sample policies and demo user
│   ├── store.js               # LocalStorage CRUD and session/theme persistence
│   ├── ui.js                  # Icons, badges, toasts, empty states, accessible dialogs
│   ├── charts.js              # Donut, bar and column charts (no external library)
│   ├── actions.js             # Endorsement, renewal, reminder, payment, cancellation modals
│   └── pages/
│       ├── auth.js            # Sign-in and registration
│       ├── dashboard.js       # Portfolio overview and derived analytics
│       ├── policies.js        # Policy register and create/edit form
│       ├── policy-detail.js   # Complete single-policy record
│       ├── endorsements.js    # Portfolio-wide endorsement register
│       ├── renewals.js        # Renewal worklist and history
│       ├── cancellations.js   # Cancellation register
│       ├── premiums.js        # Billing status and payment ledger
│       ├── reports.js         # Three reports with CSV and print output
│       └── appearance.js      # Theme and local data controls
├── docs/
│   ├── project-report.md      # 1–2 page project report
│   ├── demo-outline.md        # 3–5 minute demonstration script
│   └── qa-report.md           # Tests performed and results
├── screenshots/               # Captured UI screenshots
├── vercel.json                # Vercel static deployment configuration
├── netlify.toml               # Netlify static deployment configuration
└── .nojekyll                  # Allows underscore-prefixed paths on GitHub Pages
```

---

## Setup and running locally

ES modules require an HTTP server (opening `index.html` directly via `file://` will not work).

**Option 1 — Python (no install needed):**
```bash
cd policypro
python -m http.server 8000
```
Open <http://localhost:8000>.

**Option 2 — Node:**
```bash
cd policypro
npx serve .
```

**Option 3 — VS Code:** open the `policypro` folder and use the Live Server extension.

No `npm install`, build command or environment variables are required.

---

## Demo credentials

| Field | Value |
| --- | --- |
| Email | `admin@policypro.demo` |
| Password | `Demo1234` |

The sign-in screen also has a **Use demo account** button that signs in with these credentials. You can register an additional local account from the **Create a demo account** link; use a throwaway password only.

---

## Features

- **Dashboard** — total policies, in-force policies, policies expiring within 30 days and premium collected, all computed from stored records; policy distribution, premium-by-product and six-month collection charts; upcoming renewals and recent activity.
- **Authentication** — sign-in and registration with inline validation, clear demonstration-only notice, sign-out confirmation and a saved session.
- **Policy creation and editing** — a structured four-section form covering type, status, holder, cover, premium, dates and terms, with field-level validation and date-order checks.
- **Policy register** — live search by policy number or holder, type and status filters, five sort options, result counts, clear-filters action and populated empty states.
- **Policy detail** — full record view with cover, add-ons, premium ledger, endorsements, renewals, cancellations and chronological activity history.
- **Endorsements** — create, edit and remove endorsements with type, effective date, status, description and premium impact. Approved endorsements apply their premium adjustment and add-on once; reversing status restores the original values.
- **Renewals** — worklist of in-force policies expiring within 120 days, renewal modal that updates dates and premium, simulated reminders and a completed-renewal history.
- **Cancellations** — cancellation modal with reason, effective date and notes; updates policy status and records the event.
- **Premiums** — billing status by policy, filter and sort, payment ledger with date, method, amount and status, and simulated payment entry that updates dashboard collections.
- **Reports** — policy register, renewal report and premium report with working CSV downloads and print/PDF-ready layouts.
- **Appearance** — light and dark themes with saved preference, local-data reset with confirmation and accessibility notes.
- **Accessibility and responsive design** — keyboard navigation, visible focus rings, labelled dialogs with focus trapping, ARIA roles, semantic tables that become labelled cards below 640px, and layouts tested from 320px to 1440px with no horizontal overflow.

---

## Data storage and limitations

- Data is stored in LocalStorage under the `policypro.*` keys. Clearing site data permanently removes all records.
- The seed dataset is created on first load and can be restored from **Appearance → Reset demonstration data**.
- There is no server, account synchronisation, authentication security, backup or multi-user support.
- Premium payments, reminders and renewals are recorded locally as simulations; nothing external is contacted.
- Amounts are shown in USD. An external Google Fonts stylesheet is requested for typography; the interface falls back to system fonts when it is unavailable.

---

## Deployment

The project is entirely static and works from any static host.

**Vercel:** import the repository and use the defaults, or run `vercel` in the `policypro` directory. `vercel.json` declares the static output directory.

**Netlify:** drag the `policypro` folder onto Netlify Drop, or connect the repository with build command left empty and publish directory set to `policypro`. `netlify.toml` supplies the configuration.

**GitHub Pages:** push the `policypro` folder to a repository, then enable Pages with source "Deploy from a branch" → `main` → `/ (root)`. The included `.nojekyll` file prevents Jekyll from ignoring underscore-prefixed paths. If Pages is served from a repository subpath, no code change is needed because all asset URLs are relative.

---

## Quality assurance

Automated browser testing covered all CRUD workflows, validation, search/filter/sort, renewals, endorsements, cancellations, payments, CSV export, print action, theme switching, refresh persistence, empty data, registration, sign-out, responsive overflow at seven widths and console errors. See [`docs/qa-report.md`](docs/qa-report.md) for the performed tests and results.

---

## Screenshots

Captured in `screenshots/`:

| File | Content |
| --- | --- |
| `01-signin.png` | Sign-in screen |
| `02-dashboard.png` | Desktop dashboard |
| `03-creation-form.png` | Policy creation form |
| `04-policy-list.png` | Policy register |
| `05-policy-detail.png` | Policy detail |
| `06-endorsements.png` | Endorsements |
| `07-renewals.png` | Renewals |
| `08-reports.png` | Reports |
| `09-mobile-dashboard.png` | Mobile dashboard |
| `10-mobile-dashboard-375.png` | 375px dashboard |
| `11-mobile-policies-375.png` | 375px policy cards |
| `12-mobile-form-375.png` | 375px form |
| `13-mobile-drawer-375.png` | Mobile navigation drawer |
| `14-appearance-dark.png` | Appearance settings in dark mode |
| `15-dashboard-dark.png` | Dark-mode dashboard |
