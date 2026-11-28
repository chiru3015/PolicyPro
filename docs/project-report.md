# PolicyPro — Project Report

**Project:** Insurance Policy Management System
**Task ID:** WD-INS-003 · **Student Code:** DAS-INS-003
**Company:** Data Alcott Systems
**Frontend:** HTML5, CSS3, JavaScript · **Storage:** JavaScript objects, arrays and LocalStorage · **Database:** Not required

---

## 1. Objective

The objective was to build a complete, reliable and responsive insurance policy administration application that behaves like a real business product rather than a tutorial template. The system needed to manage the full policy lifecycle — creation, endorsement, renewal, cancellation, premium tracking and reporting — while keeping every statistic consistent with the stored records.

## 2. Technologies

The application uses semantic HTML5, CSS3 custom properties and vanilla JavaScript ES modules. Data is represented with arrays and objects and persisted with LocalStorage. Charts are drawn with inline SVG and CSS instead of an external chart library, so the interface remains fast and works without a network connection. DM Sans and Manrope are requested from Google Fonts with a system-font fallback. There is no build step, framework, backend or database.

## 3. Features delivered

- **Dashboard** with four derived summary metrics, three charts, upcoming renewals and recent activity.
- **Authentication demonstration** with sign-in, registration, field validation, demo credentials, sign-out and an explicit client-side-only warning.
- **Policy creation and editing** through a clearly structured four-section form with required-field, email, numeric and date-order validation.
- **Policy register** with live search, type/status filters, sorting, result counts and clear empty states.
- **Policy detail** showing policy information, holder, cover, premium ledger, endorsements, renewals, cancellation and activity history.
- **Endorsements** with type, description, effective date, status and premium impact; approved changes apply their financial effect once and reversals restore it.
- **Renewals** with an expiration worklist, renewal processing that updates dates and premium, simulated reminders and a completed-renewal log.
- **Cancellations** with reason, effective date and notes, plus automatic status update.
- **Premium management** with billing status, payment history and simulated payment entry wired into dashboard collections.
- **Reports** for the policy register, renewals and premiums, each with CSV export and print/PDF-ready output.
- **Appearance** with saved light/dark themes, a local-data reset and accessibility information.
- **Responsive design** validated at 320, 375, 425, 768, 1024, 1280 and 1440 pixels, including a mobile navigation drawer and tables that convert to labelled cards.

## 4. Learning outcomes

- Designing a shared data layer so that several screens always read the same source of truth.
- Building a small hash router and scoped event handling without a framework or duplicate listeners.
- Implementing financial adjustments that can be applied and reversed exactly once, avoiding double counting.
- Creating accessible modal dialogs with focus trapping, focus restoration and keyboard dismissal.
- Treating responsive design as a layout decision rather than a scaled-down desktop view, including table-to-card conversion.
- Producing meaningful empty, loading, success, error and confirmation states.
- Writing and executing browser-based QA checks against real user workflows instead of assuming code works.

## 5. Challenges and solutions

**Consistent calculations.** Dashboard totals, premium reports and policy detail all read from the same policy records and payment history. Summary values are recomputed on every render rather than stored separately, so no screen can drift out of sync.

**Endorsement reversals.** Applying a premium adjustment and later changing the endorsement status could have double-counted or left orphaned add-ons. Each endorsement stores an `applied` flag; the difference between the old and new applied state is used to adjust the premium and add-on list exactly once.

**Date handling.** Dates are stored as `YYYY-MM-DD` and parsed as local dates to avoid timezone shifts. Forms validate that the end date follows the start date and that the issue date does not follow the start date.

**Security and trust.** User-entered values are escaped before insertion into HTML. The authentication screen states plainly that credentials are local and demonstration-only, and all payments and reminders are labelled as simulated.

**Responsive tables.** Rather than duplicating markup, table cells carry `data-label` attributes and CSS converts rows into labelled cards on small screens. This preserves accessible content and avoids horizontal page overflow.

**Testing reliability.** Initial browser checks were affected by cached modules and an isolated script context. Tests were rerun against a no-cache server and key behaviours were confirmed in the main browser context before being reported as passing.

## 6. Conclusion

PolicyPro delivers all required modules as working, connected features. The interface is consistent across desktop, tablet and mobile, the underlying calculations are derived from stored records, and the project ships with documentation, deployment configuration and captured screenshots.
