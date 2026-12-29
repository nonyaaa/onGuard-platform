# OnGuard Security Platform (demonstration prototype)

Interactive customer portal and internal operations portal for **OnGuard Cybersecurity Technologies**.

> **Demonstration only.** Every organization, asset, finding, alert, incident, score and event in this app is simulated sample data stored in your browser. The app performs no network scans, sends no email/Telegram/SMS messages, processes no payments, and its sign-in is a local demo, not production authentication.

## Run it

Requires Node.js 20.19 or newer (or 22.12 or newer).

```bash
npm install
npm run dev        # http://127.0.0.1:5174
npm run build      # type check + production build in dist/
npm run preview    # serve the production build on http://127.0.0.1:4174
```

## Demo accounts

| Role | Email | Password | Lands on |
|---|---|---|---|
| Hotel customer (Organization Owner) | `demo@onguard.example` | `Demo123!` | `/app` — Abyssinia Grand Hotel |
| OnGuard analyst (internal) | `admin@onguard.example` | `Demo123!` | `/admin` — Operations portal |

The sign-in page has one-click buttons for both demo accounts. You can also register a new account (`/register`) and complete the organization onboarding wizard (`/onboarding`) to get an empty workspace.

Use **Account menu → Reset demo data** at any time to restore the original sample data and demo passwords, and to sign out.

## What is included

### Customer portal (`/app`) — signed in as Abyssinia Grand Hotel (Professional plan)

- **Overview** — derived security score (87/100 from the simulated findings), security status tiles, 7-day activity chart, asset health, recent events, priority recommendations.
- **My Assets** — registered websites, servers and applications; asset detail drawer; **Add Asset** form with authorization confirmation, validation and a pending-verification state.
- **Monitoring** — uptime per asset, 14-day activity chart, filterable recent checks, detected events, editable monitoring configuration (frequency and check types).
- **Vulnerabilities** — search, filters, sorting, detail drawer with business impact and recommended action; can mark findings in progress, resolved or accepted risk (the score updates).
- **Threat Alerts** — filters, detail drawer with a simulated log sample, and **Acknowledge** action.
- **Security Reports** — monthly reports with score, breakdown charts, observations, recommendations and a working **Download PDF report** button.
- **Incidents** — report an incident (form with validation), incident detail with progress steps, timeline and replies. Internal analyst notes are never shown to customers.
- **Notifications** — Email, Telegram (simulated connect flow) and SMS channels, with severity level per channel and test-alert feedback.
- **Subscription** — plan, usage, illustrative billing history, plan comparison and request flows.
- **Settings** — organization profile, contact details, team members and role changes (Owner, Administrator, Security Viewer), invite flow, password change interface.

### Operations portal (`/admin`) — signed in as an OnGuard analyst

- **Overview** — totals, global stacked alert chart, posture per organization, analyst priority queue, pending asset registrations.
- **Organizations** — customer list with filters and detail drawer (posture, assets, team, contact, suspend/reactivate).
- **Asset Oversight** — all assets; approve or reject pending registrations (approving starts simulated monitoring in the customer portal).
- **Security Events** — unified filterable event stream across customers with detail drawer.
- **Vulnerabilities** — cross-customer findings; prioritise, assign an analyst, update status and add remediation notes.
- **Incident Response** — master/detail workspace: assign analyst, change status, add internal notes (hidden from customers), customer-facing updates and resolution details.
- **Reports** — view and download reports, publish or move to draft, generate a demonstration report from current simulated data.
- **Subscriptions** — plan mix, account status/plan changes and onboarding progress.

### Auth flows

Login, registration, forgot password, and a 3-step organization onboarding wizard (organization details → plan → review).

## Project structure

```
src/
  components/    ui.tsx, charts.tsx, ReportDocument.tsx, layout/PortalLayout.tsx
  context/       AppContext.tsx (demo database, session, actions, toasts, localStorage persistence)
  data/          seed.ts (all fictional sample data)
  pages/         auth/, customer/, admin/, NotFound.tsx
  types/         index.ts
  utils/         format.ts, security.ts (scores, labels, derived events), icons.ts, pdf.ts (jsPDF)
```

- Stack: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, Recharts, jsPDF.
- Demo data and session persist in `localStorage`. Nothing is sent to a server.

## Before this could become a real product

- Replace local demo auth with server-side sessions, multi-factor authentication and role-based access control.
- Enforce strict tenant isolation on the server (every query scoped by organization).
- Store secrets in a secrets manager; encrypt data in transit and at rest; keep audit logs.
- Connect the contact/incident flows and notification channels to real, authorized integrations.
- Use real monitoring output from approved tools — never present simulated findings as real detections.
- Have legal review for privacy, terms and data-processing agreements.
