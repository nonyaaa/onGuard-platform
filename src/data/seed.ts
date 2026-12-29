import type {
  Alert, Asset, Check, CheckResult, Database, Incident, MonitoringConfig, NotificationSettings, Organization, Report,
  Severity, TimelineEntry, User, Vulnerability,
} from '../types'

const DAY = 86400000
const HOUR = 3600000
const MIN = 60000

/* ------------------------------------------------------------------ */
/* Seed helpers                                                        */
/* ------------------------------------------------------------------ */

function timeline(entries: [number, number, number, string, TimelineEntry['kind'], string][]): TimelineEntry[] {
  // [daysAgo, hoursAgo, minutesAgo, actor, kind, text]
  return entries.map(([d, h, m, actor, kind, text], i) => ({
    id: `tl_${i}_${d}_${h}_${m}`,
    at: new Date(Date.now() - d * DAY - h * HOUR - m * MIN).toISOString(),
    actor, kind, text,
  }))
}

function mkCheck(id: string, orgId: string, assetId: string, name: string, result: CheckResult, at: string, detail: string, durationMs: number): Check {
  return { id, orgId, assetId, name, result, at, detail, durationMs }
}

function autoChecks(orgId: string, assets: Asset[], now: Date): Check[] {
  const out: Check[] = []
  let n = 0
  const agoM = (m: number) => new Date(now.getTime() - m * MIN).toISOString()
  for (const a of assets) {
    if (a.status !== 'monitored') continue
    const rows: [string, CheckResult, string, number][] = [
      ['HTTPS availability', 'passed', `HTTP 200 in ${a.responseMs ?? 350} ms`, 5],
      ['TLS configuration', 'passed', 'Certificate valid; TLS 1.2 and 1.3 enabled', 28],
      [a.type === 'Mail Server' ? 'Mail service availability' : 'DNS records', 'passed', 'Records match expected values', 140],
    ]
    if (a.health === 'degraded') rows[1] = ['Security headers', 'warning', '1 of 5 recommended headers missing', 74]
    if (a.health === 'at-risk') rows[2] = ['Port exposure', 'failed', 'Unexpected service reachable from the public internet', 56]
    for (const [name, result, detail, mins] of rows) {
      n += 1
      out.push(mkCheck(`chk_${orgId}_${n}`, orgId, a.id, name, result, agoM(mins + n), detail, 160 + ((n * 47 + a.name.length * 13) % 340)))
    }
  }
  return out
}

function mkReport(
  m: { key: string; label: string; generatedAt: string },
  orgId: string,
  status: Report['status'],
  score: number,
  summary: string,
  highlights: string[],
  recommendations: string[],
  riskSummary: string,
  breakdown: Record<Severity, number>,
  metrics: Report['metrics'],
): Report {
  return {
    id: `rep_${orgId}_${m.key}`, orgId, period: m.key, periodLabel: m.label, generatedAt: m.generatedAt, status,
    score, summary, highlights, recommendations, riskSummary, breakdown, metrics,
  }
}

/* ------------------------------------------------------------------ */
/* Seed                                                                */
/* ------------------------------------------------------------------ */

export function freshDatabase(): Database {
  const now = new Date()
  const ago = (d = 0, h = 0, m = 0) => new Date(now.getTime() - d * DAY - h * HOUR - m * MIN).toISOString()
  const ahead = (d: number) => new Date(now.getTime() + d * DAY).toISOString()

  const month = (offset: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
      generatedAt: new Date(d.getFullYear(), d.getMonth() + 1, 2, 9, 30).toISOString(),
    }
  }
  const mm1 = month(-1)
  const mm2 = month(-2)
  const mm3 = month(-3)

  /* ---------------------------- Organizations ---------------------------- */
  const orgs: Organization[] = [
    {
      id: 'org_abyssinia', name: 'Abyssinia Grand Hotel', industry: 'Hospitality', location: 'Addis Ababa, Ethiopia',
      address: 'Bole Road, Kirkos Sub-city, Addis Ababa', website: 'www.abyssinia-grand.example',
      description: 'A 180-room business and leisure hotel with conference halls, restaurants and an online booking service.',
      plan: 'Professional', status: 'Active', onboarding: 100, joinedAt: ago(210), renewalAt: ahead(11),
      contactName: 'Selamawit Bekele', contactEmail: 'selamawit@abyssinia-grand.example', contactPhone: '+251 11 555 0142',
    },
    {
      id: 'org_learning', name: 'Addis Learning Institute', industry: 'Education', location: 'Addis Ababa, Ethiopia',
      address: 'Sarbet, Nifas Silk-Lafto, Addis Ababa', website: 'www.addislearning.example',
      description: 'A private college with more than 4,000 students and a growing online learning service.',
      plan: 'Essential', status: 'Active', onboarding: 100, joinedAt: ago(160), renewalAt: ahead(20),
      contactName: 'Mekdes Alemu', contactEmail: 'mekdes@addislearning.example', contactPhone: '+251 11 555 0177',
    },
    {
      id: 'org_medical', name: 'Horizon Medical Center', industry: 'Healthcare', location: 'Addis Ababa, Ethiopia',
      address: 'Gotera, Kolfe Keranio, Addis Ababa', website: 'www.horizonmedical.example',
      description: 'A private hospital and outpatient clinic network using a shared patient records system.',
      plan: 'Enterprise', status: 'Active', onboarding: 100, joinedAt: ago(300), renewalAt: ahead(40),
      contactName: 'Dr. Yonas Tadesse', contactEmail: 'yonas@horizonmedical.example', contactPhone: '+251 11 555 0163',
    },
    {
      id: 'org_commerce', name: 'EthioCommerce', industry: 'E-commerce', location: 'Addis Ababa, Ethiopia',
      address: 'Kazanchis, Bole, Addis Ababa', website: 'www.ethiocommerce.example',
      description: 'An online marketplace connecting local sellers with customers across Ethiopia.',
      plan: 'Professional', status: 'Trial', onboarding: 70, joinedAt: ago(18), renewalAt: ahead(12),
      contactName: 'Bethel Girma', contactEmail: 'bethel@ethiocommerce.example', contactPhone: '+251 11 555 0199',
    },
    {
      id: 'org_bluepeak', name: 'BluePeak Technologies', industry: 'Fintech', location: 'Addis Ababa, Ethiopia',
      address: 'Bole Atlas, Bole, Addis Ababa', website: 'www.bluepeak.example',
      description: 'A payments technology company offering an API for business disbursements and collections.',
      plan: 'Enterprise', status: 'Active', onboarding: 100, joinedAt: ago(120), renewalAt: ahead(25),
      contactName: 'Nahom Tesfaye', contactEmail: 'nahom@bluepeak.example', contactPhone: '+251 11 555 0185',
    },
  ]

  /* -------------------------------- Users -------------------------------- */
  const users: User[] = [
    { id: 'u_demo', name: 'Selamawit Bekele', email: 'demo@onguard.example', password: 'Demo123!', role: 'owner', orgId: 'org_abyssinia', title: 'IT & Operations Manager', status: 'active', joinedAt: ago(210) },
    { id: 'u_dawit', name: 'Dawit Haile', email: 'dawit@abyssinia-grand.example', password: 'Demo123!', role: 'admin', orgId: 'org_abyssinia', title: 'Systems Administrator', status: 'active', joinedAt: ago(180) },
    { id: 'u_hanna', name: 'Hanna Tesfaye', email: 'hanna@abyssinia-grand.example', password: 'Demo123!', role: 'viewer', orgId: 'org_abyssinia', title: 'Front Office Manager', status: 'active', joinedAt: ago(90) },
    { id: 'u_yonas', name: 'Yonas Alemu', email: 'yonas.alemu@abyssinia-grand.example', password: 'Demo123!', role: 'admin', orgId: 'org_abyssinia', title: 'Finance & Procurement Lead', status: 'invited', joinedAt: ago(2) },
    { id: 'u_platform', name: 'Daniel Mekonnen', email: 'admin@onguard.example', password: 'Demo123!', role: 'platform_admin', orgId: null, title: 'Security Operations Lead', status: 'active', joinedAt: ago(400) },
  ]

  /* ------------------------------- Assets -------------------------------- */
  const assets: Asset[] = [
    // Abyssinia Grand Hotel
    { id: 'a_ag_web', orgId: 'org_abyssinia', name: 'Official Website', type: 'Website', target: 'www.abyssinia-grand.example', description: 'Public marketing site with rooms, dining, events and contact pages.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 2), uptime30: 99.98, responseMs: 412, createdAt: ago(205), approvedAt: ago(203) },
    { id: 'a_ag_booking', orgId: 'org_abyssinia', name: 'Booking Portal', type: 'Web Application', target: 'booking.abyssinia-grand.example', description: 'Online room reservations, availability calendar and deposit payments.', status: 'monitored', health: 'degraded', lastChecked: ago(0, 0, 5), uptime30: 99.62, responseMs: 688, createdAt: ago(190), approvedAt: ago(188) },
    { id: 'a_ag_mail', orgId: 'org_abyssinia', name: 'Mail Server', type: 'Mail Server', target: 'mail.abyssinia-grand.example', description: 'Corporate email for reservations, events and management.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 9), uptime30: 99.95, responseMs: 190, createdAt: ago(150), approvedAt: ago(148) },
    { id: 'a_ag_app', orgId: 'org_abyssinia', name: 'Main Application Server', type: 'Server', target: 'app.abyssinia-grand.example', description: 'Property management system (PMS), back-office tools and the staff portal.', status: 'monitored', health: 'at-risk', lastChecked: ago(0, 0, 3), uptime30: 98.9, responseMs: 540, createdAt: ago(140), approvedAt: ago(138) },
    // Addis Learning Institute
    { id: 'a_ali_web', orgId: 'org_learning', name: 'Main Website', type: 'Website', target: 'www.addislearning.example', description: 'Programmes, admissions and news for prospective students.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 1, 12), uptime30: 99.97, responseMs: 380, createdAt: ago(158), approvedAt: ago(156) },
    { id: 'a_ali_portal', orgId: 'org_learning', name: 'Student Portal', type: 'Web Application', target: 'portal.addislearning.example', description: 'Student sign-in, results and course registration.', status: 'monitored', health: 'degraded', lastChecked: ago(0, 0, 6), uptime30: 99.38, responseMs: 910, createdAt: ago(152), approvedAt: ago(150) },
    { id: 'a_ali_files', orgId: 'org_learning', name: 'File Server', type: 'Server', target: 'files.addislearning.example', description: 'Shared staff documents and lecture materials.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 2, 40), uptime30: 99.92, responseMs: 240, createdAt: ago(120), approvedAt: ago(118) },
    // Horizon Medical Center
    { id: 'a_hmc_web', orgId: 'org_medical', name: 'Clinic Website', type: 'Website', target: 'www.horizonmedical.example', description: 'Public site with departments, doctors and appointment information.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 8), uptime30: 99.99, responseMs: 350, createdAt: ago(295), approvedAt: ago(293) },
    { id: 'a_hmc_portal', orgId: 'org_medical', name: 'Patient Portal', type: 'Web Application', target: 'portal.horizonmedical.example', description: 'Appointment booking and test results for patients.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 4), uptime30: 99.96, responseMs: 470, createdAt: ago(292), approvedAt: ago(290) },
    { id: 'a_hmc_records', orgId: 'org_medical', name: 'Records Server', type: 'Server', target: 'records.horizonmedical.example', description: 'Electronic patient records system used across the hospital.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 11), uptime30: 99.99, responseMs: 280, createdAt: ago(290), approvedAt: ago(288) },
    { id: 'a_hmc_lab', orgId: 'org_medical', name: 'Laboratory API', type: 'API', target: 'api.horizonmedical.example', description: 'Lab order and results interface used by partner clinics.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 5), uptime30: 99.94, responseMs: 310, createdAt: ago(240), approvedAt: ago(238) },
    { id: 'a_hmc_mail', orgId: 'org_medical', name: 'Mail Server', type: 'Mail Server', target: 'mail.horizonmedical.example', description: 'Corporate email for clinical and administrative staff.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 1, 25), uptime30: 99.95, responseMs: 205, createdAt: ago(230), approvedAt: ago(228) },
    { id: 'a_hmc_intake', orgId: 'org_medical', name: 'New Patient Intake', type: 'Web Application', target: 'intake.horizonmedical.example', description: 'New online form for patient registration, waiting for monitoring approval.', status: 'pending', health: 'unknown', lastChecked: null, uptime30: null, responseMs: null, createdAt: ago(1, 2), approvedAt: null },
    // EthioCommerce
    { id: 'a_ec_store', orgId: 'org_commerce', name: 'Online Store', type: 'Website', target: 'www.ethiocommerce.example', description: 'Public marketplace storefront and product catalogue.', status: 'monitored', health: 'degraded', lastChecked: ago(0, 0, 7), uptime30: 99.12, responseMs: 1180, createdAt: ago(17), approvedAt: ago(15) },
    { id: 'a_ec_checkout', orgId: 'org_commerce', name: 'Checkout API', type: 'API', target: 'checkout.ethiocommerce.example', description: 'Cart, pricing and payment initiation for all sellers.', status: 'monitored', health: 'at-risk', lastChecked: ago(0, 0, 3), uptime30: 98.41, responseMs: 1340, createdAt: ago(16), approvedAt: ago(14) },
    { id: 'a_ec_sellers', orgId: 'org_commerce', name: 'Seller Portal', type: 'Web Application', target: 'sellers.ethiocommerce.example', description: 'Seller onboarding, product uploads and payouts.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 14), uptime30: 99.88, responseMs: 620, createdAt: ago(12), approvedAt: ago(10) },
    { id: 'a_ec_hooks', orgId: 'org_commerce', name: 'Payments Webhook', type: 'API', target: 'hooks.ethiocommerce.example', description: 'Receives payment status callbacks from the bank gateway.', status: 'pending', health: 'unknown', lastChecked: null, uptime30: null, responseMs: null, createdAt: ago(2, 4), approvedAt: null },
    // BluePeak Technologies
    { id: 'a_bp_web', orgId: 'org_bluepeak', name: 'Corporate Website', type: 'Website', target: 'www.bluepeak.example', description: 'Public product, pricing and company pages.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 15), uptime30: 99.99, responseMs: 330, createdAt: ago(118), approvedAt: ago(116) },
    { id: 'a_bp_app', orgId: 'org_bluepeak', name: 'Client Dashboard', type: 'Web Application', target: 'app.bluepeak.example', description: 'Business customers manage payments and API keys here.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 5), uptime30: 99.97, responseMs: 410, createdAt: ago(116), approvedAt: ago(114) },
    { id: 'a_bp_api', orgId: 'org_bluepeak', name: 'Public API', type: 'API', target: 'api.bluepeak.example', description: 'Disbursement and collection endpoints for business clients.', status: 'monitored', health: 'degraded', lastChecked: ago(0, 0, 6), uptime30: 99.52, responseMs: 760, createdAt: ago(115), approvedAt: ago(113) },
    { id: 'a_bp_auth', orgId: 'org_bluepeak', name: 'Authentication Service', type: 'Server', target: 'auth.bluepeak.example', description: 'Single sign-on and token issuing for all products.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 9), uptime30: 99.98, responseMs: 220, createdAt: ago(110), approvedAt: ago(108) },
    { id: 'a_bp_data', orgId: 'org_bluepeak', name: 'Data Warehouse', type: 'Server', target: 'data.bluepeak.example', description: 'Reporting and reconciliation database.', status: 'monitored', health: 'healthy', lastChecked: ago(0, 0, 18), uptime30: 99.91, responseMs: 510, createdAt: ago(100), approvedAt: ago(98) },
  ]

  /* ----------------------------- Vulnerabilities ----------------------------- */
  const vulns: Vulnerability[] = [
    // Abyssinia Grand Hotel — open: critical 6 + high 3 + medium 1.5 (+ info 0) = 10.5
    {
      id: 'v_ag_1', orgId: 'org_abyssinia', assetId: 'a_ag_app', title: 'Exposed administrative endpoint', severity: 'critical',
      status: 'in-progress', category: 'Configuration', detectedAt: ago(2, 3, 10), statusChangedAt: ago(1, 6, 0),
      description: 'The staff application server answers administration requests from the public internet. In this simulation, the administration page path was reachable without a network restriction.',
      impact: 'An attacker who finds the page can try to guess passwords or exploit weaknesses in the login form. Staff tools should only be reachable from trusted networks.',
      recommendation: 'Allow access only from the hotel network or a VPN. Require multi-factor authentication for administrator accounts. Remove or rename default administration paths.',
      resolution: null, assignedTo: 'Daniel Mekonnen', prioritized: true, note: 'Hotel IT is preparing a VPN rule. Confirmed the page is still reachable.',
    },
    {
      id: 'v_ag_2', orgId: 'org_abyssinia', assetId: 'a_ag_app', title: 'Outdated server software', severity: 'high',
      status: 'open', category: 'Software', detectedAt: ago(4, 1, 20), statusChangedAt: null,
      description: 'In this simulation, the application server reports an older release line that no longer receives security fixes. Version details are withheld in this demo.',
      impact: 'Known weaknesses in older versions give attackers a way in. A compromised server can expose guest records and booking data.',
      recommendation: 'Plan an update window. Test the update on a copy first, then install the latest supported release and restart monitoring checks.',
      resolution: null, assignedTo: 'Daniel Mekonnen', prioritized: false, note: null,
    },
    {
      id: 'v_ag_3', orgId: 'org_abyssinia', assetId: 'a_ag_web', title: 'Missing HTTP security headers', severity: 'medium',
      status: 'open', category: 'Configuration', detectedAt: ago(6, 2, 0), statusChangedAt: null,
      description: 'Website responses do not include headers that tell browsers to block inline scripts, refuse framing and enforce HTTPS.',
      impact: 'Without these headers, visitors are more exposed to script injection and fake login pages placed over your site.',
      recommendation: 'Add Content-Security-Policy, X-Frame-Options (or frame-ancestors), X-Content-Type-Options and Strict-Transport-Security headers at the web server or CDN.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_ag_4', orgId: 'org_abyssinia', assetId: 'a_ag_booking', title: 'TLS certificate renewal due in 38 days', severity: 'info',
      status: 'open', category: 'Certificate', detectedAt: ago(1, 2, 0), statusChangedAt: null,
      description: 'The booking portal certificate is valid and correctly configured. In this simulation it expires in 38 days.',
      impact: 'No impact today. An expired certificate would block reservations and alarm guests.',
      recommendation: 'Renew the certificate before it expires. Automatic renewal is recommended.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_ag_5', orgId: 'org_abyssinia', assetId: 'a_ag_booking', title: 'Weak TLS configuration', severity: 'medium',
      status: 'resolved', category: 'Configuration', detectedAt: ago(18, 4, 0), statusChangedAt: ago(5, 2, 0),
      description: 'The booking portal accepted older TLS settings and a weak cipher suite.',
      impact: 'Traffic between guests and the booking portal could be downgraded to weaker encryption.',
      recommendation: 'Disable TLS 1.0 and TLS 1.1, remove weak cipher suites and prefer TLS 1.3.',
      resolution: 'Legacy protocols were disabled and the server now accepts TLS 1.2 and 1.3 only. Re-check passed.', assignedTo: 'Liya Bekele', prioritized: false, note: null,
    },
    {
      id: 'v_ag_6', orgId: 'org_abyssinia', assetId: 'a_ag_web', title: 'Outdated content management plug-in', severity: 'high',
      status: 'resolved', category: 'Software', detectedAt: ago(35, 5, 0), statusChangedAt: ago(30, 1, 0),
      description: 'A website plug-in was running a release with known security fixes missing.',
      impact: 'An attacker could use the plug-in to change website content or add unwanted pages.',
      recommendation: 'Update the plug-in and remove any add-ons that are not in use.',
      resolution: 'Plug-in updated to the current release and unused add-ons were removed.', assignedTo: 'Liya Bekele', prioritized: false, note: null,
    },
    {
      id: 'v_ag_7', orgId: 'org_abyssinia', assetId: 'a_ag_web', title: 'Directory listing enabled', severity: 'low',
      status: 'resolved', category: 'Configuration', detectedAt: ago(40, 2, 0), statusChangedAt: ago(37, 3, 0),
      description: 'The web server listed the contents of folders that do not have an index page.',
      impact: 'Visitors could browse files and folder names that were not meant to be public.',
      recommendation: 'Turn off directory listing in the web server configuration.',
      resolution: 'Directory listing disabled for all public folders.', assignedTo: null, prioritized: false, note: null,
    },

    // Addis Learning Institute — open: high 3 + medium 1.5 = 4.5
    {
      id: 'v_ali_1', orgId: 'org_learning', assetId: 'a_ali_files', title: 'Outdated server software', severity: 'high',
      status: 'open', category: 'Software', detectedAt: ago(3, 2, 0), statusChangedAt: null,
      description: 'In this simulation, the file server runs an older software release line without current security fixes.',
      impact: 'Shared staff documents and student materials could be exposed or altered if the server is compromised.',
      recommendation: 'Schedule an update for the file server software and keep automatic updates on where possible.',
      resolution: null, assignedTo: 'Liya Bekele', prioritized: false, note: null,
    },
    {
      id: 'v_ali_2', orgId: 'org_learning', assetId: 'a_ali_web', title: 'Missing HTTP security headers', severity: 'medium',
      status: 'open', category: 'Configuration', detectedAt: ago(8, 1, 0), statusChangedAt: null,
      description: 'The main website does not send recommended browser security headers.',
      impact: 'Applicants could be more exposed to fake login pages placed over the admissions site.',
      recommendation: 'Add the recommended security headers at the web server or hosting panel.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_ali_3', orgId: 'org_learning', assetId: 'a_ali_web', title: 'Server version disclosed in response headers', severity: 'low',
      status: 'resolved', category: 'Configuration', detectedAt: ago(25, 2, 0), statusChangedAt: ago(21, 1, 0),
      description: 'Web responses included the exact server software version.',
      impact: 'Attackers can match the version to known weaknesses more easily.',
      recommendation: 'Remove or generalise version details from server response headers.',
      resolution: 'Server version details removed from responses.', assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_ali_4', orgId: 'org_learning', assetId: 'a_ali_portal', title: 'TLS certificate renewal due in 26 days', severity: 'info',
      status: 'open', category: 'Certificate', detectedAt: ago(1, 1, 0), statusChangedAt: null,
      description: 'The student portal certificate is valid and will expire in 26 days in this simulation.',
      impact: 'No impact today. An expired certificate would stop students from signing in safely.',
      recommendation: 'Renew the certificate before it expires and enable automatic renewal.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },

    // Horizon Medical Center — open: high 3 + medium 1.5 + low 0.5 = 5
    {
      id: 'v_hmc_1', orgId: 'org_medical', assetId: 'a_hmc_records', title: 'Outdated server software', severity: 'high',
      status: 'in-progress', category: 'Software', detectedAt: ago(5, 3, 0), statusChangedAt: ago(2, 2, 0),
      description: 'In this simulation, the records server runs an older release line without current security fixes.',
      impact: 'Patient records could be exposed if the server is compromised. Clinical systems must stay available.',
      recommendation: 'Agree a maintenance window with the clinical team, test the update, then install the latest supported release.',
      resolution: null, assignedTo: 'Liya Bekele', prioritized: true, note: 'Maintenance window requested for the weekend.',
    },
    {
      id: 'v_hmc_2', orgId: 'org_medical', assetId: 'a_hmc_web', title: 'Missing HTTP security headers', severity: 'medium',
      status: 'open', category: 'Configuration', detectedAt: ago(9, 4, 0), statusChangedAt: null,
      description: 'The clinic website does not send recommended browser security headers.',
      impact: 'Visitors are more exposed to fake pages placed over the public site.',
      recommendation: 'Add the recommended security headers at the web server or CDN.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_hmc_3', orgId: 'org_medical', assetId: 'a_hmc_web', title: 'Server version disclosed in response headers', severity: 'low',
      status: 'open', category: 'Configuration', detectedAt: ago(9, 4, 0), statusChangedAt: null,
      description: 'Web responses include the exact server software version.',
      impact: 'Attackers can match the version to known weaknesses more easily.',
      recommendation: 'Remove or generalise version details from server response headers.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_hmc_4', orgId: 'org_medical', assetId: 'a_hmc_records', title: 'Exposed administrative endpoint', severity: 'high',
      status: 'resolved', category: 'Configuration', detectedAt: ago(42, 2, 0), statusChangedAt: ago(38, 1, 0),
      description: 'An administration interface on the records server was reachable from the public internet.',
      impact: 'Attackers could target the login page directly.',
      recommendation: 'Restrict the interface to the hospital network or a VPN and require multi-factor authentication.',
      resolution: 'Access is now limited to the hospital network and vendor VPN. Multi-factor authentication enabled.', assignedTo: 'Daniel Mekonnen', prioritized: false, note: null,
    },

    // EthioCommerce — open: critical 6 + critical 6 + high 3 + medium 1.5 = 16.5
    {
      id: 'v_ec_1', orgId: 'org_commerce', assetId: 'a_ec_checkout', title: 'Exposed administrative endpoint', severity: 'critical',
      status: 'open', category: 'Configuration', detectedAt: ago(1, 5, 0), statusChangedAt: null,
      description: 'An administration interface on the checkout API is reachable from any network.',
      impact: 'An attacker could attempt to change prices, disable payment methods or read configuration details.',
      recommendation: 'Restrict the interface with an allow-list or VPN and require multi-factor authentication immediately.',
      resolution: null, assignedTo: 'Daniel Mekonnen', prioritized: true, note: null,
    },
    {
      id: 'v_ec_2', orgId: 'org_commerce', assetId: 'a_ec_checkout', title: 'Outdated gateway software', severity: 'critical',
      status: 'in-progress', category: 'Software', detectedAt: ago(2, 6, 0), statusChangedAt: ago(1, 2, 0),
      description: 'In this simulation, the API gateway runs an older release line with missing security fixes.',
      impact: 'A compromised gateway sits in front of every payment. Customer and seller data could be exposed.',
      recommendation: 'Upgrade the gateway to the latest supported release in an agreed maintenance window.',
      resolution: null, assignedTo: 'Liya Bekele', prioritized: true, note: 'Upgrade planned for Thursday night.',
    },
    {
      id: 'v_ec_3', orgId: 'org_commerce', assetId: 'a_ec_store', title: 'Missing HTTP security headers', severity: 'high',
      status: 'open', category: 'Configuration', detectedAt: ago(6, 3, 0), statusChangedAt: null,
      description: 'The storefront does not send the recommended browser security headers. This is rated higher for shops because checkout pages are the main target.',
      impact: 'Shoppers are more exposed to script injection and fake payment forms placed over the store.',
      recommendation: 'Add a Content-Security-Policy and the other recommended headers at the web server or CDN.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_ec_4', orgId: 'org_commerce', assetId: 'a_ec_sellers', title: 'Weak TLS configuration', severity: 'medium',
      status: 'open', category: 'Configuration', detectedAt: ago(7, 1, 0), statusChangedAt: null,
      description: 'The seller portal accepts older TLS versions and one weak cipher suite.',
      impact: 'Seller sign-in details could be exposed on weak networks.',
      recommendation: 'Disable TLS 1.0 and TLS 1.1, remove weak cipher suites and prefer TLS 1.3.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_ec_5', orgId: 'org_commerce', assetId: 'a_ec_store', title: 'Directory listing enabled', severity: 'low',
      status: 'resolved', category: 'Configuration', detectedAt: ago(14, 2, 0), statusChangedAt: ago(9, 3, 0),
      description: 'The web server listed the contents of folders without an index page.',
      impact: 'Visitors could browse files that were not meant to be public.',
      recommendation: 'Turn off directory listing in the web server configuration.',
      resolution: 'Directory listing disabled.', assignedTo: null, prioritized: false, note: null,
    },

    // BluePeak Technologies — open: critical 6 + high 3 + medium 1.5 + low 0.5 = 11
    {
      id: 'v_bp_1', orgId: 'org_bluepeak', assetId: 'a_bp_api', title: 'Exposed administrative endpoint', severity: 'critical',
      status: 'in-progress', category: 'Configuration', detectedAt: ago(2, 1, 0), statusChangedAt: ago(1, 4, 0),
      description: 'An API management console on the public API host responds to requests from the public internet.',
      impact: 'Client API keys and routing rules could be changed by an attacker who reaches the console.',
      recommendation: 'Restrict console access to the office network or VPN, enforce multi-factor authentication and review access logs.',
      resolution: null, assignedTo: 'Daniel Mekonnen', prioritized: true, note: 'Temporary network rule applied while the VPN restriction is tested.',
    },
    {
      id: 'v_bp_2', orgId: 'org_bluepeak', assetId: 'a_bp_data', title: 'Outdated server software', severity: 'high',
      status: 'open', category: 'Software', detectedAt: ago(5, 2, 0), statusChangedAt: null,
      description: 'In this simulation, the reporting database host runs an older release line without current security fixes.',
      impact: 'Historical transaction data could be exposed if the host is compromised.',
      recommendation: 'Plan an update for the reporting host and confirm that backups are recent before changes.',
      resolution: null, assignedTo: 'Liya Bekele', prioritized: false, note: null,
    },
    {
      id: 'v_bp_3', orgId: 'org_bluepeak', assetId: 'a_bp_web', title: 'Missing HTTP security headers', severity: 'medium',
      status: 'open', category: 'Configuration', detectedAt: ago(9, 3, 0), statusChangedAt: null,
      description: 'The corporate website does not send recommended browser security headers.',
      impact: 'Visitors are more exposed to fake pages placed over the public site.',
      recommendation: 'Add the recommended security headers at the web server or CDN.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_bp_4', orgId: 'org_bluepeak', assetId: 'a_bp_app', title: 'Server version disclosed in response headers', severity: 'low',
      status: 'open', category: 'Configuration', detectedAt: ago(9, 3, 0), statusChangedAt: null,
      description: 'Responses from the client dashboard include the exact server software version.',
      impact: 'Attackers can match the version to known weaknesses more easily.',
      recommendation: 'Remove or generalise version details from response headers.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
    {
      id: 'v_bp_5', orgId: 'org_bluepeak', assetId: 'a_bp_api', title: 'Weak TLS configuration', severity: 'medium',
      status: 'resolved', category: 'Configuration', detectedAt: ago(24, 4, 0), statusChangedAt: ago(17, 2, 0),
      description: 'The public API accepted older TLS versions for a small number of client connections.',
      impact: 'API traffic from older clients could be downgraded to weaker encryption.',
      recommendation: 'Disable TLS 1.0 and TLS 1.1 and notify clients that still use them.',
      resolution: 'Legacy protocols disabled. Two clients were moved to TLS 1.2+.', assignedTo: 'Liya Bekele', prioritized: false, note: null,
    },
    {
      id: 'v_bp_6', orgId: 'org_bluepeak', assetId: 'a_bp_app', title: 'TLS certificate renewal due in 21 days', severity: 'info',
      status: 'open', category: 'Certificate', detectedAt: ago(1, 5, 0), statusChangedAt: null,
      description: 'The client dashboard certificate is valid and expires in 21 days in this simulation.',
      impact: 'No impact today. Renewal is routine.',
      recommendation: 'Renew the certificate before it expires.',
      resolution: null, assignedTo: null, prioritized: false, note: null,
    },
  ]

  /* -------------------------------- Alerts -------------------------------- */
  const alerts: Alert[] = [
    {
      id: 'al_ag_1', orgId: 'org_abyssinia', assetId: 'a_ag_app', title: 'Repeated failed authentication attempts', severity: 'high',
      source: 'Authentication monitoring', status: 'acknowledged', detectedAt: ago(0, 5, 10), acknowledgedAt: ago(0, 4, 32),
      description: '63 failed sign-in attempts were made against the staff portal from four addresses within 12 minutes. No sign-in succeeded in the simulated log sample.',
      nextStep: 'Confirm with your IT team that no staff account is locked out. OnGuard has rate-limited and is watching for repeat attempts.',
      evidence: [
        '14:02:11  POST /staff/login  401  fail  198.51.100.24',
        '14:03:47  POST /staff/login  401  fail  198.51.100.24',
        '14:07:02  POST /staff/login  401  fail  203.0.113.58',
        '14:09:35  POST /staff/login  429  blocked (rate limit applied)',
      ],
    },
    {
      id: 'al_ag_2', orgId: 'org_abyssinia', assetId: 'a_ag_web', title: 'Unusual login activity', severity: 'medium',
      source: 'Account activity monitoring', status: 'new', detectedAt: ago(0, 2, 15), acknowledgedAt: null,
      description: 'A content editor account signed in to the website manager from an unrecognised device and network. The sign-in succeeded after one failed attempt.',
      nextStep: 'Confirm with the person who manages website content that this was them. If not, reset the password and end the session.',
      evidence: [
        '17:21:02  login  fail  editor@abyssinia-grand.example  device=unknown',
        '17:21:40  login  ok    editor@abyssinia-grand.example  network=unrecognised',
        '17:22:15  page view  /website-manager/media',
      ],
    },
    {
      id: 'al_ag_3', orgId: 'org_abyssinia', assetId: 'a_ag_booking', title: 'Suspicious traffic pattern', severity: 'medium',
      source: 'Network monitoring', status: 'acknowledged', detectedAt: ago(1, 3, 20), acknowledgedAt: ago(1, 2, 45),
      description: 'A high number of automated requests hit the booking search page from a single network over 20 minutes. Response times stayed normal.',
      nextStep: 'No action needed from you yet. We are watching the network for repeat activity and will report if it changes.',
      evidence: [
        '09:12  GET /rooms/search  203.0.113.58  61 requests / min',
        '09:26  GET /rooms/search  203.0.113.58  70 requests / min',
        '09:33  rate rule applied; traffic returned to normal',
      ],
    },
    {
      id: 'al_ag_4', orgId: 'org_abyssinia', assetId: 'a_ag_app', title: 'Unexpected service exposure', severity: 'high',
      source: 'Port monitoring', status: 'closed', detectedAt: ago(4, 2, 10), acknowledgedAt: ago(4, 1, 50),
      description: 'A file-sharing service became reachable on port 8443 from the public internet for about six minutes.',
      nextStep: 'Closed. The port was blocked again by hotel IT and we confirmed it no longer responds. No action needed.',
      evidence: [
        '08:40  port scan  app.abyssinia-grand.example  8443 open',
        '08:46  port scan  app.abyssinia-grand.example  8443 closed',
      ],
    },

    // Addis Learning Institute
    {
      id: 'al_ali_1', orgId: 'org_learning', assetId: 'a_ali_portal', title: 'Repeated failed authentication attempts', severity: 'high',
      source: 'Authentication monitoring', status: 'new', detectedAt: ago(0, 3, 5), acknowledgedAt: null,
      description: '38 failed sign-in attempts were made against the student portal against a small set of student numbers.',
      nextStep: 'Ask the registrar to remind students not to share passwords. We are watching for a password-spray pattern.',
      evidence: [
        '10:14  POST /portal/login  401  fail  student=STU-2291',
        '10:17  POST /portal/login  401  fail  student=STU-2291',
        '10:19  POST /portal/login  429  blocked (rate limit applied)',
      ],
    },
    {
      id: 'al_ali_2', orgId: 'org_learning', assetId: 'a_ali_web', title: 'Suspicious traffic pattern', severity: 'medium',
      source: 'Network monitoring', status: 'acknowledged', detectedAt: ago(2, 4, 0), acknowledgedAt: ago(2, 3, 10),
      description: 'Automated requests scanned the admissions pages for common content management paths.',
      nextStep: 'No action needed. The requests did not reach any active admin path, and the pattern has stopped.',
      evidence: ['12/26 21:02  GET /admissions/../../admin  404', '12/26 21:05  GET /admissions/wp-login  404'],
    },
    {
      id: 'al_ali_3', orgId: 'org_learning', assetId: 'a_ali_portal', title: 'TLS certificate expiring soon', severity: 'low',
      source: 'Certificate monitoring', status: 'closed', detectedAt: ago(9, 1, 0), acknowledgedAt: ago(8, 20, 0),
      description: 'The student portal certificate entered its renewal window and was renewed by the hosting provider.',
      nextStep: 'Closed. The new certificate is valid for 12 months.',
      evidence: ['certificate serial 4F:2A:… renewed; valid until next year'],
    },

    // Horizon Medical Center
    {
      id: 'al_hmc_1', orgId: 'org_medical', assetId: 'a_hmc_records', title: 'Unusual login activity', severity: 'medium',
      source: 'Account activity monitoring', status: 'acknowledged', detectedAt: ago(1, 6, 0), acknowledgedAt: ago(1, 5, 15),
      description: 'A receptionist account signed in to the records server outside normal shift hours from the staff network.',
      nextStep: 'Confirm with the staff member that they worked late. No further action is needed if confirmed.',
      evidence: ['03:42  login  ok  reception2@horizonmedical.example  network=staff-wifi'],
    },
    {
      id: 'al_hmc_2', orgId: 'org_medical', assetId: 'a_hmc_lab', title: 'Unexpected service exposure', severity: 'high',
      source: 'Port monitoring', status: 'closed', detectedAt: ago(11, 2, 0), acknowledgedAt: ago(11, 1, 30),
      description: 'A test database port on the laboratory API host responded publicly for eight minutes.',
      nextStep: 'Closed. Access was restricted to the vendor network and the port no longer responds.',
      evidence: ['port 5432 open from public address', 'port 5432 closed after firewall update'],
    },

    // EthioCommerce
    {
      id: 'al_ec_1', orgId: 'org_commerce', assetId: 'a_ec_checkout', title: 'Card-testing traffic pattern', severity: 'critical',
      source: 'Threat detection', status: 'new', detectedAt: ago(0, 1, 20), acknowledgedAt: null,
      description: 'A large volume of small-value checkout attempts came from many addresses in a short period. This matches the pattern of automated card testing.',
      nextStep: 'Enable extra verification on the checkout page and contact your payment provider now. OnGuard is blocking the source ranges.',
      evidence: [
        '18:12  POST /v1/checkout  amount=10  addresses=41  declined=39',
        '18:18  POST /v1/checkout  amount=10  addresses=63  declined=61',
        '18:21  rule applied: source range temporarily blocked',
      ],
    },
    {
      id: 'al_ec_2', orgId: 'org_commerce', assetId: 'a_ec_store', title: 'Unexpected service exposure', severity: 'high',
      source: 'Port monitoring', status: 'acknowledged', detectedAt: ago(1, 5, 0), acknowledgedAt: ago(1, 4, 10),
      description: 'A staging preview endpoint on the storefront became reachable from the public internet.',
      nextStep: 'Remove the preview endpoint from the public DNS record when convenient.',
      evidence: ['preview.ethiocommerce.example resolved publicly', 'basic sign-in page shown'],
    },
    {
      id: 'al_ec_3', orgId: 'org_commerce', assetId: 'a_ec_sellers', title: 'Unusual login activity', severity: 'medium',
      source: 'Account activity monitoring', status: 'new', detectedAt: ago(0, 4, 40), acknowledgedAt: null,
      description: 'A seller account signed in from two countries within 30 minutes.',
      nextStep: 'Temporarily hold payouts for this seller and ask them to confirm the activity.',
      evidence: ['15:02  login  ok  seller=1087  country=ET', '15:31  login  ok  seller=1087  country=AE'],
    },
    {
      id: 'al_ec_4', orgId: 'org_commerce', assetId: 'a_ec_sellers', title: 'Repeated failed authentication attempts', severity: 'medium',
      source: 'Authentication monitoring', status: 'closed', detectedAt: ago(8, 1, 0), acknowledgedAt: ago(7, 22, 0),
      description: 'A seller account was locked after 12 failed sign-in attempts.',
      nextStep: 'Closed. The seller reset their password and signed in normally.',
      evidence: ['12 failures in 4 minutes; account locked; password reset'],
    },

    // BluePeak Technologies
    {
      id: 'al_bp_1', orgId: 'org_bluepeak', assetId: 'a_bp_api', title: 'Unusual API access pattern', severity: 'high',
      source: 'Threat detection', status: 'new', detectedAt: ago(0, 2, 50), acknowledgedAt: null,
      description: 'One client API key requested transaction status records for identifiers outside that client\'s usual pattern, from a new network.',
      nextStep: 'Contact the client to confirm the activity. If not confirmed, rotate the key and review recent requests.',
      evidence: [
        '16:44  GET /v2/transactions?ref=…  key=pk_live_8f2c  network=unrecognised',
        '16:47  GET /v2/transactions?ref=…  key=pk_live_8f2c  12 requests',
        '16:52  rule applied: key temporarily throttled',
      ],
    },
    {
      id: 'al_bp_2', orgId: 'org_bluepeak', assetId: 'a_bp_auth', title: 'Repeated failed authentication attempts', severity: 'medium',
      source: 'Authentication monitoring', status: 'acknowledged', detectedAt: ago(2, 2, 0), acknowledgedAt: ago(2, 1, 20),
      description: 'A burst of failed sign-ins targeted the authentication service from a single network.',
      nextStep: 'No action needed. The source network is blocked for 24 hours.',
      evidence: ['27 failures in 3 minutes from 192.0.2.44; blocked'],
    },
    {
      id: 'al_bp_3', orgId: 'org_bluepeak', assetId: 'a_bp_api', title: 'Suspicious traffic pattern', severity: 'medium',
      source: 'Network monitoring', status: 'closed', detectedAt: ago(12, 3, 0), acknowledgedAt: ago(11, 20, 0),
      description: 'Request volume from one client doubled for 15 minutes during a scheduled batch.',
      nextStep: 'Closed. The client confirmed a scheduled data migration.',
      evidence: ['request rate 2.1x baseline for 15 min; client confirmed migration'],
    },
  ]

  /* ------------------------------- Incidents ------------------------------- */
  const incTl = (
    rows: [number, number, number, string, TimelineEntry['kind'], string][],
  ): TimelineEntry[] => timeline(rows)

  const incidents: Incident[] = [
    {
      id: 'inc_ag_1', ref: 'INC-2026-0142', orgId: 'org_abyssinia', assetId: 'a_ag_mail',
      title: 'Phishing email asking a guest to change payment details', category: 'Phishing or suspicious email',
      description: 'A guest forwarded an email that asked them to re-send a deposit to a new bank account. It looks like it came from our reservations address.',
      severity: 'high', status: 'investigating', source: 'customer',
      contactName: 'Selamawit Bekele', contactEmail: 'demo@onguard.example', contactPhone: '+251 11 555 0142',
      createdAt: ago(1, 3, 0), updatedAt: ago(0, 6, 0), assignee: 'Daniel Mekonnen', resolution: null,
      timeline: incTl([
        [1, 3, 0, 'Selamawit Bekele', 'system', 'Incident report submitted through the customer portal.'],
        [1, 2, 25, 'Daniel Mekonnen', 'status', 'Status changed to Under investigation.'],
        [1, 2, 20, 'Daniel Mekonnen', 'note', 'Reviewed mail server logs for the sending address. No sign that the reservations mailbox was accessed. The message came from an outside server using a similar display name.'],
        [1, 1, 10, 'Daniel Mekonnen', 'update', 'We confirmed the message did not come from your mail server. No staff account was compromised. We recommend a short notice to guests that deposits are only requested through the booking portal.'],
        [0, 6, 0, 'Selamawit Bekele', 'customer', 'Thank you. We sent the notice to guests with upcoming bookings this morning.'],
      ]),
    },
    {
      id: 'inc_ag_2', ref: 'INC-2026-0138', orgId: 'org_abyssinia', assetId: 'a_ag_booking',
      title: 'Booking portal slow during morning peak', category: 'Availability or performance',
      description: 'Response times on the booking portal rose sharply between 08:00 and 09:00 for two days in a row.',
      severity: 'medium', status: 'awaiting', source: 'monitoring',
      contactName: 'Selamawit Bekele', contactEmail: 'demo@onguard.example', contactPhone: '+251 11 555 0142',
      createdAt: ago(5, 4, 0), updatedAt: ago(2, 1, 0), assignee: 'Marta Assefa', resolution: null,
      timeline: incTl([
        [5, 4, 0, 'OnGuard monitoring', 'system', 'Opened automatically from availability checks on the booking portal.'],
        [5, 3, 30, 'Marta Assefa', 'status', 'Status changed to Under investigation.'],
        [4, 2, 0, 'Marta Assefa', 'note', 'Slow responses overlap with the nightly backup window on the main application server. Disk activity on the shared host is the likely cause.'],
        [2, 1, 0, 'Marta Assefa', 'status', 'Status changed to Awaiting customer.'],
        [2, 0, 55, 'Marta Assefa', 'update', 'The slow responses line up with the nightly backup job. Please confirm whether the backup can move to 02:00, outside booking hours, or run on a separate host.'],
      ]),
    },
    {
      id: 'inc_ag_3', ref: 'INC-2026-0134', orgId: 'org_abyssinia', assetId: 'a_ag_app',
      title: 'Public file share on application server', category: 'Unauthorized access',
      description: 'Monitoring found a file-sharing service reachable on port 8443 and confirmed it was not an approved service.',
      severity: 'high', status: 'resolved', source: 'monitoring',
      contactName: 'Selamawit Bekele', contactEmail: 'demo@onguard.example', contactPhone: '+251 11 555 0142',
      createdAt: ago(4, 2, 20), updatedAt: ago(3, 5, 0), assignee: 'Daniel Mekonnen',
      resolution: 'Port 8443 was blocked at the firewall and the unused file-sharing service was stopped. A re-check confirmed the port no longer responds.',
      timeline: incTl([
        [4, 2, 15, 'OnGuard monitoring', 'system', 'Opened from alert: Unexpected service exposure on the main application server.'],
        [4, 1, 55, 'Daniel Mekonnen', 'status', 'Status changed to Under investigation.'],
        [4, 1, 40, 'Daniel Mekonnen', 'note', 'The service appears to be an earlier file-sharing tool left running after a migration. No sign of file access from outside the hotel.'],
        [4, 0, 30, 'Daniel Mekonnen', 'update', 'Please block port 8443 at the firewall and stop the file-sharing service on the application server.'],
        [3, 6, 0, 'Daniel Mekonnen', 'note', 'Hotel IT blocked the port. Re-check confirmed the service no longer responds.'],
        [3, 5, 0, 'Daniel Mekonnen', 'status', 'Status changed to Resolved.'],
      ]),
    },
    {
      id: 'inc_ag_4', ref: 'INC-2026-0129', orgId: 'org_abyssinia', assetId: 'a_ag_mail',
      title: 'Suspicious email reported by front desk', category: 'Phishing or suspicious email',
      description: 'The front desk received an email that claimed to be an invoice from a regular supplier and asked for a bank change.',
      severity: 'medium', status: 'closed', source: 'customer',
      contactName: 'Selamawit Bekele', contactEmail: 'demo@onguard.example', contactPhone: '+251 11 555 0142',
      createdAt: ago(14, 2, 0), updatedAt: ago(12, 4, 0), assignee: 'Marta Assefa',
      resolution: 'No payment was made. The domain used by the sender was blocked and staff received a short reminder on invoice checks.',
      timeline: incTl([
        [14, 2, 0, 'Selamawit Bekele', 'system', 'Incident report submitted through the customer portal.'],
        [14, 1, 20, 'Marta Assefa', 'status', 'Status changed to Under investigation.'],
        [13, 3, 0, 'Marta Assefa', 'note', 'Sender domain was registered three days ago and does not belong to the supplier.'],
        [13, 2, 0, 'Marta Assefa', 'update', 'This is a supplier invoice scam. Do not change any bank details. We blocked the sender domain.'],
        [12, 5, 0, 'Marta Assefa', 'resolution', 'Resolution recorded: No payment was made. Sender domain blocked and staff briefed.'],
        [12, 4, 0, 'Marta Assefa', 'status', 'Status changed to Closed.'],
      ]),
    },

    // Addis Learning Institute
    {
      id: 'inc_ali_1', ref: 'INC-2026-0140', orgId: 'org_learning', assetId: 'a_ali_portal',
      title: 'Results page showed another student\'s grade', category: 'Data exposure or leak',
      description: 'A student reported that one page on the results section showed another student\'s name and grade after signing in.',
      severity: 'high', status: 'investigating', source: 'customer',
      contactName: 'Mekdes Alemu', contactEmail: 'mekdes@addislearning.example', contactPhone: '+251 11 555 0177',
      createdAt: ago(2, 5, 0), updatedAt: ago(1, 2, 0), assignee: 'Daniel Mekonnen', resolution: null,
      timeline: incTl([
        [2, 5, 0, 'Mekdes Alemu', 'system', 'Incident report submitted through the customer portal.'],
        [2, 4, 10, 'Daniel Mekonnen', 'status', 'Status changed to Under investigation.'],
        [2, 3, 30, 'Daniel Mekonnen', 'note', 'The results page caches records by student number. A shared link can return the cached record of the previous student for up to 10 minutes.'],
        [1, 2, 0, 'Daniel Mekonnen', 'update', 'We reproduced the issue on an example account. Ask your developers to disable caching on the results page and to check who viewed it since Monday.'],
      ]),
    },
    {
      id: 'inc_ali_2', ref: 'INC-2026-0131', orgId: 'org_learning', assetId: 'a_ali_portal',
      title: 'Student portal unavailable for 25 minutes', category: 'Availability or performance',
      description: 'The student portal returned errors during the morning registration period.',
      severity: 'medium', status: 'resolved', source: 'monitoring',
      contactName: 'Mekdes Alemu', contactEmail: 'mekdes@addislearning.example', contactPhone: '+251 11 555 0177',
      createdAt: ago(10, 3, 0), updatedAt: ago(10, 1, 0), assignee: 'Marta Assefa',
      resolution: 'The database connection pool was exhausted by a report query. The hosting provider restarted the service and limited the report query.',
      timeline: incTl([
        [10, 3, 0, 'OnGuard monitoring', 'system', 'Opened from failed availability checks on the student portal.'],
        [10, 2, 45, 'Marta Assefa', 'status', 'Status changed to Under investigation.'],
        [10, 2, 15, 'Marta Assefa', 'note', 'Database connection pool reached its limit during course registration.'],
        [10, 1, 10, 'Marta Assefa', 'resolution', 'Resolution recorded: service restarted and the heavy report query was limited.'],
        [10, 1, 0, 'Marta Assefa', 'status', 'Status changed to Resolved.'],
      ]),
    },

    // Horizon Medical Center
    {
      id: 'inc_hmc_1', ref: 'INC-2026-0139', orgId: 'org_medical', assetId: 'a_hmc_records',
      title: 'Suspicious sign-in to scheduling account', category: 'Suspected account compromise',
      description: 'Monitoring saw a scheduling account sign in from an unrecognised network late at night.',
      severity: 'high', status: 'awaiting', source: 'monitoring',
      contactName: 'Dr. Yonas Tadesse', contactEmail: 'yonas@horizonmedical.example', contactPhone: '+251 11 555 0163',
      createdAt: ago(1, 8, 0), updatedAt: ago(0, 5, 0), assignee: 'Marta Assefa', resolution: null,
      timeline: incTl([
        [1, 8, 0, 'OnGuard monitoring', 'system', 'Opened from unusual login activity on the records server.'],
        [1, 7, 30, 'Marta Assefa', 'status', 'Status changed to Under investigation.'],
        [1, 6, 0, 'Marta Assefa', 'note', 'The account was used to open two patient appointment records. The session was ended from our side. No export was recorded.'],
        [0, 5, 30, 'Marta Assefa', 'status', 'Status changed to Awaiting customer.'],
        [0, 5, 0, 'Marta Assefa', 'update', 'Please confirm the account owner did not work overnight. We recommend resetting the password and enabling multi-factor authentication for all scheduling accounts.'],
      ]),
    },
    {
      id: 'inc_hmc_2', ref: 'INC-2026-0120', orgId: 'org_medical', assetId: 'a_hmc_mail',
      title: 'Staff reported a suspicious email', category: 'Phishing or suspicious email',
      description: 'A billing officer received an email that asked them to open a payroll document.',
      severity: 'medium', status: 'closed', source: 'customer',
      contactName: 'Dr. Yonas Tadesse', contactEmail: 'yonas@horizonmedical.example', contactPhone: '+251 11 555 0163',
      createdAt: ago(22, 5, 0), updatedAt: ago(21, 2, 0), assignee: 'Daniel Mekonnen',
      resolution: 'The attachment was not opened. The sender address was blocked and the message was removed from staff mailboxes.',
      timeline: incTl([
        [22, 5, 0, 'Dr. Yonas Tadesse', 'system', 'Incident report submitted through the customer portal.'],
        [22, 4, 0, 'Daniel Mekonnen', 'status', 'Status changed to Under investigation.'],
        [22, 3, 20, 'Daniel Mekonnen', 'note', 'Attachment matched a known document-scam pattern. No mailbox rules or sign-ins were changed.'],
        [21, 3, 0, 'Daniel Mekonnen', 'resolution', 'Resolution recorded: message removed, sender blocked, staff briefed.'],
        [21, 2, 0, 'Daniel Mekonnen', 'status', 'Status changed to Closed.'],
      ]),
    },

    // EthioCommerce
    {
      id: 'inc_ec_1', ref: 'INC-2026-0143', orgId: 'org_commerce', assetId: 'a_ec_store',
      title: 'Customers report fake discount messages', category: 'Phishing or suspicious email',
      description: 'Several customers received messages on WhatsApp that offered a 60% discount and linked to a page that copies our store design.',
      severity: 'high', status: 'submitted', source: 'customer',
      contactName: 'Bethel Girma', contactEmail: 'bethel@ethiocommerce.example', contactPhone: '+251 11 555 0199',
      createdAt: ago(0, 3, 10), updatedAt: ago(0, 3, 10), assignee: null, resolution: null,
      timeline: incTl([
        [0, 3, 10, 'Bethel Girma', 'system', 'Incident report submitted through the customer portal.'],
      ]),
    },

    // BluePeak Technologies
    {
      id: 'inc_bp_1', ref: 'INC-2026-0141', orgId: 'org_bluepeak', assetId: 'a_bp_api',
      title: 'Client reports unusual API key usage', category: 'Suspected account compromise',
      description: 'A client noticed transaction status requests that they did not make and contacted our support desk.',
      severity: 'high', status: 'investigating', source: 'customer',
      contactName: 'Nahom Tesfaye', contactEmail: 'nahom@bluepeak.example', contactPhone: '+251 11 555 0185',
      createdAt: ago(1, 4, 30), updatedAt: ago(0, 7, 0), assignee: 'Daniel Mekonnen', resolution: null,
      timeline: incTl([
        [1, 4, 30, 'Nahom Tesfaye', 'system', 'Incident report submitted through the customer portal.'],
        [1, 3, 50, 'Daniel Mekonnen', 'status', 'Status changed to Under investigation.'],
        [1, 3, 10, 'Daniel Mekonnen', 'note', 'The requests match the unusual API access alert raised today. Source network is new for this key.'],
        [0, 7, 0, 'Daniel Mekonnen', 'update', 'We recommend rotating the affected key now. We are keeping the temporary throttle in place until the client confirms the new key is working.'],
      ]),
    },
  ]

  /* -------------------------------- Checks -------------------------------- */
  const checks: Check[] = [
    mkCheck('chk_ag_01', 'org_abyssinia', 'a_ag_web', 'HTTPS availability', 'passed', ago(0, 0, 2), 'HTTP 200 in 412 ms', 412),
    mkCheck('chk_ag_02', 'org_abyssinia', 'a_ag_web', 'TLS certificate', 'passed', ago(0, 0, 42), 'Valid certificate, 62 days remaining', 168),
    mkCheck('chk_ag_03', 'org_abyssinia', 'a_ag_web', 'Security headers', 'warning', ago(0, 3, 5), '2 of 5 recommended headers missing', 204),
    mkCheck('chk_ag_04', 'org_abyssinia', 'a_ag_web', 'Port exposure', 'passed', ago(0, 5, 10), 'Only ports 80 and 443 reachable', 311),
    mkCheck('chk_ag_05', 'org_abyssinia', 'a_ag_web', 'DNS records', 'passed', ago(0, 8, 20), 'A record matches the expected host', 142),
    mkCheck('chk_ag_06', 'org_abyssinia', 'a_ag_booking', 'HTTPS availability', 'passed', ago(0, 0, 5), 'HTTP 200 in 688 ms (slower than 7-day average)', 688),
    mkCheck('chk_ag_07', 'org_abyssinia', 'a_ag_booking', 'TLS configuration', 'passed', ago(0, 0, 46), 'TLS 1.2 and 1.3 enabled; legacy ciphers disabled', 221),
    mkCheck('chk_ag_08', 'org_abyssinia', 'a_ag_booking', 'Security headers', 'passed', ago(0, 4, 2), 'All 5 recommended headers present', 196),
    mkCheck('chk_ag_09', 'org_abyssinia', 'a_ag_booking', 'Port exposure', 'passed', ago(0, 7, 15), 'Only port 443 reachable', 288),
    mkCheck('chk_ag_10', 'org_abyssinia', 'a_ag_booking', 'DNS records', 'passed', ago(0, 9, 40), 'Records match expected values', 133),
    mkCheck('chk_ag_11', 'org_abyssinia', 'a_ag_mail', 'Mail service availability', 'passed', ago(0, 0, 9), 'SMTP and IMAP responding in 190 ms', 190),
    mkCheck('chk_ag_12', 'org_abyssinia', 'a_ag_mail', 'TLS configuration', 'passed', ago(0, 0, 52), 'STARTTLS enforced on mail ports', 241),
    mkCheck('chk_ag_13', 'org_abyssinia', 'a_ag_mail', 'DNS records', 'warning', ago(0, 3, 30), 'SPF record present; DMARC policy not set', 151),
    mkCheck('chk_ag_14', 'org_abyssinia', 'a_ag_mail', 'Port exposure', 'passed', ago(0, 6, 5), 'Ports 25, 465, 587 and 993 reachable as expected', 302),
    mkCheck('chk_ag_15', 'org_abyssinia', 'a_ag_app', 'HTTPS availability', 'passed', ago(0, 0, 3), 'HTTP 200 in 540 ms', 540),
    mkCheck('chk_ag_16', 'org_abyssinia', 'a_ag_app', 'TLS configuration', 'passed', ago(0, 0, 48), 'Certificate valid; TLS 1.2 and 1.3 enabled', 214),
    mkCheck('chk_ag_17', 'org_abyssinia', 'a_ag_app', 'Security headers', 'warning', ago(0, 2, 50), '2 of 5 recommended headers missing', 178),
    mkCheck('chk_ag_18', 'org_abyssinia', 'a_ag_app', 'Port exposure', 'failed', ago(0, 1, 55), 'Administrative interface reachable from the public internet', 605),
    ...autoChecks('org_learning', assets, now),
    ...autoChecks('org_medical', assets, now),
    ...autoChecks('org_commerce', assets, now),
    ...autoChecks('org_bluepeak', assets, now),
  ]

  /* ------------------------------- Reports ------------------------------- */
  const reports: Report[] = [
    mkReport(
      mm1, 'org_abyssinia', 'published', 84,
      'November closed with a security score of 84 out of 100. Monitoring ran without gaps across all four registered assets. One critical finding was raised late in the month: an administrative interface on the main application server answered requests from the public internet. It is being remediated. No confirmed data breach appears in the simulated data for this period.',
      [
        'All 4 registered assets stayed under continuous monitoring for the full month.',
        'One critical finding (exposed administrative endpoint) and one high finding (outdated server software) were raised on the main application server.',
        'The booking portal TLS configuration was corrected and that finding was closed on 24 November.',
        'Email records were reviewed. A DMARC record is still not set on the mail domain.',
      ],
      [
        'Restrict the administrative interface on the main application server to the hotel network or a VPN, and add multi-factor authentication.',
        'Schedule an update window for the application server software and test the update on a copy first.',
        'Add the recommended HTTP security headers to the public website.',
        'Publish a DMARC record for the mail domain and renew the booking portal certificate before it expires.',
      ],
      'Overall risk is assessed as Moderate. The exposed administrative endpoint is the main driver. Closing it and updating the application server software would remove most of the current risk and is expected to lift the score into the nineties (simulated estimate).',
      { critical: 1, high: 3, medium: 3, low: 2, info: 1 },
      { assets: 4, monitored: 4, openFindings: 5, resolvedFindings: 4, alerts: 7 },
    ),
    mkReport(
      mm2, 'org_abyssinia', 'published', 81,
      'October closed with a security score of 81 out of 100. Coverage stayed complete across all four assets. Two older weaknesses on the public website, an outdated content management plug-in and directory listing, were fixed during the month. Response times on the booking portal were steady.',
      [
        'All 4 registered assets were monitored for the whole month.',
        'The website plug-in was updated and directory listing was disabled.',
        'One high finding (outdated server software) stayed open on the main application server.',
      ],
      [
        'Plan the application server software update.',
        'Add the recommended HTTP security headers to the public website.',
        'Harden the TLS configuration on the booking portal.',
      ],
      'Overall risk is assessed as Moderate, driven by the outdated server software finding on the main application server.',
      { critical: 0, high: 2, medium: 2, low: 2, info: 1 },
      { assets: 4, monitored: 4, openFindings: 5, resolvedFindings: 3, alerts: 6 },
    ),
    mkReport(
      mm3, 'org_abyssinia', 'published', 79,
      'September closed with a security score of 79 out of 100. Monitoring started for the mail server and stayed in place for the other three assets. Several configuration weaknesses were found on the public website and the booking portal.',
      [
        'All 4 registered assets were monitored by the end of the month.',
        'Three configuration findings were raised on the public website and booking portal.',
        'One high finding was raised after an automated review of server software versions.',
      ],
      [
        'Update the website content management plug-in.',
        'Disable directory listing on the public website.',
        'Disable legacy TLS settings on the booking portal.',
      ],
      'Overall risk is assessed as Moderate. Most findings are configuration issues that can be fixed quickly.',
      { critical: 0, high: 2, medium: 2, low: 1, info: 1 },
      { assets: 4, monitored: 4, openFindings: 4, resolvedFindings: 2, alerts: 5 },
    ),

    // Addis Learning Institute
    mkReport(
      mm1, 'org_learning', 'published', 93,
      'November closed with a security score of 93 out of 100. All three registered assets are monitored. The student portal showed slower response times during peak class hours, and two configuration findings remain open.',
      [
        'All 3 registered assets stayed under continuous monitoring.',
        'A server version disclosure on the main website was fixed and closed.',
        'The file server software is out of date and needs an update window.',
      ],
      [
        'Schedule an update for the file server software.',
        'Add the recommended HTTP security headers to the main website.',
        'Review the student portal capacity before the next registration period.',
      ],
      'Overall risk is assessed as Low to Moderate. The outdated file server software is the main item to address.',
      { critical: 0, high: 1, medium: 1, low: 1, info: 1 },
      { assets: 3, monitored: 3, openFindings: 2, resolvedFindings: 1, alerts: 4 },
    ),
    mkReport(
      mm2, 'org_learning', 'published', 91,
      'October closed with a security score of 91 out of 100. Monitoring covered all three assets. Two configuration findings were raised on the main website and the file server during the month.',
      [
        'All 3 registered assets were monitored for the whole month.',
        'A burst of failed sign-ins on the student portal stopped without any account being accessed.',
      ],
      [
        'Add the recommended HTTP security headers to the main website.',
        'Update the file server software.',
      ],
      'Overall risk is assessed as Low. Findings are configuration issues without signs of misuse.',
      { critical: 0, high: 1, medium: 1, low: 0, info: 1 },
      { assets: 3, monitored: 3, openFindings: 2, resolvedFindings: 1, alerts: 3 },
    ),

    // Horizon Medical Center
    mkReport(
      mm1, 'org_medical', 'published', 95,
      'November closed with a security score of 95 out of 100. Five registered assets were monitored continuously and a sixth, the new patient intake form, was submitted for approval. The records server software update is in progress with a planned maintenance window.',
      [
        'Five registered assets were monitored with no gaps; patient data systems stayed available.',
        'An exposed administrative interface on the records server was restricted and closed as a finding.',
        'The new patient intake form is waiting for monitoring approval.',
      ],
      [
        'Complete the records server software update in the agreed maintenance window.',
        'Add the recommended HTTP security headers to the clinic website.',
        'Protect the new patient intake form with multi-factor authentication for staff accounts.',
      ],
      'Overall risk is assessed as Low. The main dependency is the planned maintenance window for the records server.',
      { critical: 0, high: 2, medium: 1, low: 1, info: 0 },
      { assets: 6, monitored: 5, openFindings: 3, resolvedFindings: 1, alerts: 2 },
    ),

    // BluePeak Technologies
    mkReport(
      mm1, 'org_bluepeak', 'published', 86,
      'November closed with a security score of 86 out of 100. All five registered assets were monitored. One critical finding was raised on the public API host and is being remediated. Legacy TLS settings were disabled and that finding was closed.',
      [
        'All 5 registered assets stayed under continuous monitoring.',
        'The public API TLS configuration was corrected and the finding was closed.',
        'One critical finding (exposed administrative endpoint) remains in progress on the public API host.',
      ],
      [
        'Restrict the API management console to the office network or VPN and enforce multi-factor authentication.',
        'Plan an update for the reporting database host.',
        'Add the recommended HTTP security headers to the corporate website.',
      ],
      'Overall risk is assessed as Moderate. The exposed API management console is the main driver and should be closed first.',
      { critical: 1, high: 1, medium: 2, low: 1, info: 1 },
      { assets: 5, monitored: 5, openFindings: 4, resolvedFindings: 1, alerts: 5 },
    ),
    mkReport(
      mm2, 'org_bluepeak', 'published', 84,
      'October closed with a security score of 84 out of 100. Monitoring covered all five assets. Three configuration findings were raised during the month and the API TLS finding was still open at month end.',
      [
        'All 5 registered assets were monitored for the whole month.',
        'A burst of failed sign-ins against the authentication service was blocked automatically.',
      ],
      [
        'Harden the TLS configuration on the public API.',
        'Add the recommended HTTP security headers to the corporate website.',
      ],
      'Overall risk is assessed as Moderate. Most items are configuration findings that can be fixed quickly.',
      { critical: 0, high: 2, medium: 2, low: 1, info: 0 },
      { assets: 5, monitored: 5, openFindings: 4, resolvedFindings: 0, alerts: 4 },
    ),
  ]

  /* ----------------------- Monitoring and notifications ----------------------- */
  const defaultChecks = { availability: true, tls: true, headers: true, ports: true, dns: true }
  const monitoring: Record<string, MonitoringConfig> = {}
  for (const o of orgs) {
    monitoring[o.id] = {
      interval: o.plan === 'Essential' ? '30m' : '15m', checks: { ...defaultChecks }, updatedAt: ago(20, 3, 0),
    }
  }

  const defaultSettings = (contactEmail: string): NotificationSettings => ({
    email: { enabled: true, address: contactEmail, severity: 'high' },
    telegram: { enabled: false, connected: false, handle: '', severity: 'critical' },
    sms: { enabled: false, phone: '', severity: 'critical' },
  })
  const notifications: Record<string, NotificationSettings> = {}
  for (const o of orgs) notifications[o.id] = defaultSettings(o.contactEmail)
  notifications.org_abyssinia = {
    email: { enabled: true, address: 'security@abyssinia-grand.example', severity: 'high' },
    telegram: { enabled: true, connected: true, handle: '@selamawit_b', severity: 'critical' },
    sms: { enabled: false, phone: '+251 91 234 5678', severity: 'critical' },
  }

  return {
    version: DB_VERSION, seededAt: now.toISOString(), orgs, users, assets, vulns, alerts, incidents, reports, checks,
    monitoring, notifications,
  }
}

export const DB_VERSION = 3
