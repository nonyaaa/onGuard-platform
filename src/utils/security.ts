import type {
  Alert, AlertStatus, Asset, AssetHealth, AssetType, Database, Incident, IncidentStatus, NotificationSeverity,
  Organization, PlanId, Role, SecurityEvent, Severity, VulnStatus, Vulnerability,
} from '../types'

/* ------------------------------------------------------------------ */
/* Labels and colours                                                  */
/* ------------------------------------------------------------------ */

export const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low', 'info']

export const SEVERITY: Record<Severity, { label: string; text: string; bg: string; dot: string; hex: string }> = {
  critical: { label: 'Critical', text: 'text-crit', bg: 'bg-crit-soft', dot: 'bg-crit', hex: '#B4232F' },
  high: { label: 'High', text: 'text-high', bg: 'bg-high-soft', dot: 'bg-high', hex: '#C2410C' },
  medium: { label: 'Medium', text: 'text-med', bg: 'bg-med-soft', dot: 'bg-med', hex: '#B7791F' },
  low: { label: 'Low', text: 'text-low', bg: 'bg-low-soft', dot: 'bg-low', hex: '#0F766E' },
  info: { label: 'Informational', text: 'text-info', bg: 'bg-info-soft', dot: 'bg-info', hex: '#7C8DA1' },
}

export const VULN_STATUS: Record<VulnStatus, { label: string; cls: string }> = {
  open: { label: 'Open', cls: 'bg-crit-soft text-crit' },
  'in-progress': { label: 'In progress', cls: 'bg-med-soft text-med' },
  resolved: { label: 'Resolved', cls: 'bg-[#E3F3EC] text-[#17694A]' },
  'accepted-risk': { label: 'Accepted risk', cls: 'bg-info-soft text-info' },
}

export const ALERT_STATUS: Record<AlertStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-crit-soft text-crit' },
  acknowledged: { label: 'Acknowledged', cls: 'bg-low-soft text-low' },
  investigating: { label: 'Under investigation', cls: 'bg-med-soft text-med' },
  closed: { label: 'Closed', cls: 'bg-info-soft text-info' },
}

export const INCIDENT_STATUS: Record<IncidentStatus, { label: string; cls: string; step: number }> = {
  submitted: { label: 'Submitted', cls: 'bg-info-soft text-info', step: 1 },
  investigating: { label: 'Under investigation', cls: 'bg-med-soft text-med', step: 2 },
  awaiting: { label: 'Awaiting customer', cls: 'bg-[#FDF0E6] text-high', step: 3 },
  resolved: { label: 'Resolved', cls: 'bg-[#E3F3EC] text-[#17694A]', step: 4 },
  closed: { label: 'Closed', cls: 'bg-info-soft text-info', step: 5 },
}

export const INCIDENT_FLOW: IncidentStatus[] = ['submitted', 'investigating', 'awaiting', 'resolved', 'closed']

export const ASSET_TYPE_LIST: AssetType[] = ['Website', 'Web Application', 'API', 'Server', 'Mail Server']

export const ASSET_HEALTH: Record<AssetHealth, { label: string; cls: string; bar: string }> = {
  healthy: { label: 'Healthy', cls: 'bg-[#E3F3EC] text-[#17694A]', bar: 'bg-[#2E9E74]' },
  degraded: { label: 'Degraded', cls: 'bg-med-soft text-med', bar: 'bg-med' },
  'at-risk': { label: 'At risk', cls: 'bg-crit-soft text-crit', bar: 'bg-crit' },
  offline: { label: 'Offline', cls: 'bg-crit-soft text-crit', bar: 'bg-crit' },
  unknown: { label: 'Not checked', cls: 'bg-info-soft text-info', bar: 'bg-info' },
}

export const ASSET_MONITOR_LABEL: Record<Asset['status'], { label: string; cls: string }> = {
  monitored: { label: 'Monitored', cls: 'bg-low-soft text-low' },
  pending: { label: 'Pending verification', cls: 'bg-med-soft text-med' },
  rejected: { label: 'Not approved', cls: 'bg-crit-soft text-crit' },
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Organization Owner',
  admin: 'Administrator',
  viewer: 'Security Viewer',
  platform_admin: 'OnGuard Analyst',
}

export const ROLE_INFO: { role: Role; label: string; text: string }[] = [
  { role: 'owner', label: 'Organization Owner', text: 'Full access. Manages the subscription, billing details, organization profile and team. There is one owner per organization.' },
  { role: 'admin', label: 'Administrator', text: 'Manages assets, monitoring settings, incidents and team invitations. Can acknowledge alerts and update findings.' },
  { role: 'viewer', label: 'Security Viewer', text: 'Read-only access to dashboards, assets, findings, alerts, reports and incidents. Cannot make changes.' },
]

export const NOTIFICATION_SEVERITY: Record<NotificationSeverity, string> = {
  critical: 'Critical only',
  high: 'High and above',
  all: 'All security alerts',
}

export const INCIDENT_CATEGORIES = [
  'Phishing or suspicious email',
  'Suspected account compromise',
  'Malware or ransomware',
  'Unauthorized access',
  'Website defacement or tampering',
  'Data exposure or leak',
  'Availability or performance',
  'Other',
]

export const ANALYSTS = ['Daniel Mekonnen', 'Marta Assefa', 'Liya Bekele', 'Samuel Girma']

export const INDUSTRIES = ['Hospitality', 'Education', 'Healthcare', 'E-commerce', 'Fintech', 'Corporate', 'Other']

export interface PlanInfo {
  id: PlanId
  tagline: string
  assetLimit: number | null
  features: string[]
  featured?: boolean
}

export const PLANS: PlanInfo[] = [
  {
    id: 'Essential',
    tagline: 'For small businesses beginning their cybersecurity journey.',
    assetLimit: 3,
    features: ['Monitoring for core websites and servers', 'Vulnerability tracking', 'Email alerts', 'Periodic summary report'],
  },
  {
    id: 'Professional',
    tagline: 'For growing businesses that need broader monitoring and reporting.',
    assetLimit: 10,
    featured: true,
    features: ['Broader asset coverage', 'Threat detection and alerting', 'Email and Telegram alerts', 'Detailed reports with priorities', 'Incident response assistance'],
  },
  {
    id: 'Enterprise',
    tagline: 'For larger organizations requiring customized coverage and dedicated support.',
    assetLimit: null,
    features: ['Coverage designed around your assets', 'Email, Telegram and SMS alerts', 'Tailored assessments', 'Dedicated support contact'],
  },
]

export function planById(id: PlanId): PlanInfo {
  return PLANS.find((p) => p.id === id) ?? PLANS[1]!
}

/* ------------------------------------------------------------------ */
/* Security score (derived from simulated findings)                    */
/* ------------------------------------------------------------------ */

const VULN_WEIGHT: Record<Severity, number> = { critical: 6, high: 3, medium: 1.5, low: 0.5, info: 0 }
const NEW_ALERT_WEIGHT: Record<Severity, number> = { critical: 2, high: 1, medium: 0.5, low: 0, info: 0 }
const HEALTH_WEIGHT: Record<AssetHealth, number> = { 'at-risk': 1.5, degraded: 0.5, offline: 2.5, healthy: 0, unknown: 0 }

export interface ScoreResult {
  score: number | null
  grade: string
  standing: string
  standingTone: 'good' | 'warn' | 'bad' | 'neutral'
  monitored: number
  openVulns: number
  criticalOpen: number
  newAlerts: number
  factors: { label: string; penalty: number; max: number; hint: string }[]
}

export function scoreTone(score: number | null): { grade: string; stroke: string } {
  if (score === null) return { grade: 'No data', stroke: '#94A3B8' }
  if (score >= 90) return { grade: 'Excellent', stroke: '#0E9F7A' }
  if (score >= 80) return { grade: 'Good', stroke: '#087E8B' }
  if (score >= 65) return { grade: 'Fair', stroke: '#C98A0B' }
  return { grade: 'At risk', stroke: '#B4232F' }
}

export function orgScore(db: Database, orgId: string): ScoreResult {
  const monitored = db.assets.filter((a) => a.orgId === orgId && a.status === 'monitored')
  const openV = db.vulns.filter((v) => v.orgId === orgId && (v.status === 'open' || v.status === 'in-progress'))
  const newA = db.alerts.filter((a) => a.orgId === orgId && a.status === 'new')
  const criticalOpen = openV.filter((v) => v.severity === 'critical').length

  if (monitored.length === 0) {
    return {
      score: null, grade: 'No data', standing: 'Setup in progress', standingTone: 'neutral',
      monitored: 0, openVulns: openV.length, criticalOpen, newAlerts: newA.length, factors: [],
    }
  }

  const vulnPenalty = openV.reduce((sum, v) => sum + VULN_WEIGHT[v.severity], 0)
  const alertPenalty = newA.reduce((sum, a) => sum + NEW_ALERT_WEIGHT[a.severity], 0)
  const assetPenalty = monitored.reduce((sum, a) => sum + HEALTH_WEIGHT[a.health], 0)
  const raw = 100 - vulnPenalty - alertPenalty - assetPenalty
  const score = Math.max(0, Math.round(raw))

  let standing = 'Good standing'
  let standingTone: ScoreResult['standingTone'] = 'good'
  if (criticalOpen > 0) { standing = 'Needs attention'; standingTone = 'warn' }
  else if (score < 65) { standing = 'At risk'; standingTone = 'bad' }
  else if (score < 85) { standing = 'Fair'; standingTone = 'warn' }

  return {
    score,
    grade: scoreTone(score).grade,
    standing,
    standingTone,
    monitored: monitored.length,
    openVulns: openV.length,
    criticalOpen,
    newAlerts: newA.length,
    factors: [
      { label: 'Open vulnerabilities', penalty: vulnPenalty, max: 24, hint: `${openV.length} open or in progress` },
      { label: 'Unacknowledged alerts', penalty: alertPenalty, max: 6, hint: `${newA.length} awaiting acknowledgement` },
      { label: 'Asset health', penalty: assetPenalty, max: 6, hint: `${monitored.length} monitored assets` },
    ],
  }
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

export function buildEvents(db: Database): SecurityEvent[] {
  const events: SecurityEvent[] = []
  for (const a of db.alerts) {
    events.push({
      id: `ev_${a.id}`, orgId: a.orgId, assetId: a.assetId, type: 'Alert', title: a.title, severity: a.severity,
      at: a.detectedAt, status: ALERT_STATUS[a.status].label, detail: a.description,
    })
  }
  for (const v of db.vulns) {
    events.push({
      id: `ev_${v.id}`, orgId: v.orgId, assetId: v.assetId, type: 'Finding', title: v.title, severity: v.severity,
      at: v.detectedAt, status: VULN_STATUS[v.status].label, detail: v.description,
    })
  }
  for (const i of db.incidents) {
    events.push({
      id: `ev_${i.id}`, orgId: i.orgId, assetId: i.assetId, type: 'Incident', title: i.title, severity: i.severity,
      at: i.createdAt, status: INCIDENT_STATUS[i.status].label, detail: i.description,
    })
  }
  for (const c of db.checks) {
    if (c.result === 'passed') continue
    events.push({
      id: `ev_${c.id}`, orgId: c.orgId, assetId: c.assetId, type: 'Monitoring',
      title: `${c.name}: ${c.result === 'failed' ? 'check failed' : 'warning'}`,
      severity: c.result === 'failed' ? 'medium' : 'low', at: c.at,
      status: c.result === 'failed' ? 'Failed' : 'Warning', detail: c.detail,
    })
  }
  return events.sort((a, b) => b.at.localeCompare(a.at))
}

export function withinPeriod(iso: string, period: '24h' | '7d' | '30d' | 'all'): boolean {
  if (period === 'all') return true
  const ms = period === '24h' ? 86400000 : period === '7d' ? 7 * 86400000 : 30 * 86400000
  return Date.now() - new Date(iso).getTime() <= ms
}

/* ------------------------------------------------------------------ */
/* Deterministic simulated activity                                    */
/* ------------------------------------------------------------------ */

function hashText(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface ActivityPoint {
  day: string
  full: string
  events: number
  alerts: number
  critical: number
  high: number
  medium: number
  low: number
}

/** Deterministic simulated monitoring activity for charts. Not real detections. */
export function activitySeries(seedText: string, days: number): ActivityPoint[] {
  const r = rng(hashText(seedText))
  const out: ActivityPoint[] = []
  const now = new Date()
  const dailyEvents: number[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const weekend = d.getDay() === 0 || d.getDay() === 6
    const events = Math.round((weekend ? 12 : 20) + r() * 16)
    const roll = r()
    const critical = roll > 0.93 ? 1 : 0
    const high = roll > 0.55 ? 1 + (r() > 0.8 ? 1 : 0) : roll > 0.35 ? 1 : 0
    const medium = roll > 0.25 ? Math.floor(r() * 3) : 0
    const low = roll > 0.5 ? Math.floor(r() * 2) + (r() > 0.7 ? 1 : 0) : 0
    dailyEvents.push(events)
    out.push({
      day: days <= 7 ? SHORT_DAYS[d.getDay()]! : `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`,
      full: `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`,
      events,
      alerts: critical + high + medium + low,
      critical, high, medium, low,
    })
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Recommendations                                                     */
/* ------------------------------------------------------------------ */

export interface Recommendation {
  id: string
  severity: Severity
  title: string
  text: string
  context: string
  to: string
}

export function priorityRecommendations(db: Database, orgId: string, limit = 4): Recommendation[] {
  const assets = db.assets
  const recs: Recommendation[] = []
  const open = db.vulns
    .filter((v) => v.orgId === orgId && (v.status === 'open' || v.status === 'in-progress') && v.severity !== 'info')
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity))
  for (const v of open) {
    recs.push({
      id: v.id, severity: v.severity, title: v.title, text: v.recommendation,
      context: assets.find((a) => a.id === v.assetId)?.name ?? 'Asset', to: '/app/vulnerabilities',
    })
  }
  const newHigh = db.alerts
    .filter((a) => a.orgId === orgId && a.status === 'new' && (a.severity === 'critical' || a.severity === 'high'))
  for (const a of newHigh) {
    recs.push({
      id: a.id, severity: a.severity, title: `Review alert: ${a.title}`, text: a.nextStep,
      context: assets.find((x) => x.id === a.assetId)?.name ?? 'Asset', to: '/app/alerts',
    })
  }
  const rank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 }
  return recs.sort((a, b) => rank[a.severity] - rank[b.severity]).slice(0, limit)
}

/* ------------------------------------------------------------------ */
/* Small query helpers                                                 */
/* ------------------------------------------------------------------ */

export function assetName(db: Database, assetId: string | null): string {
  return db.assets.find((a) => a.id === assetId)?.name ?? 'No asset linked'
}

export function orgName(db: Database, orgId: string): string {
  return db.orgs.find((o) => o.id === orgId)?.name ?? 'Unknown organization'
}

export function orgById(db: Database, orgId: string | null): Organization | undefined {
  return db.orgs.find((o) => o.id === orgId)
}

export function severityCounts(vulns: Vulnerability[]): Record<Severity, number> {
  const out: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 }
  for (const v of vulns) out[v.severity] += 1
  return out
}

export function activeAlerts(alerts: Alert[]): Alert[] {
  return alerts.filter((a) => a.status === 'new' || a.status === 'acknowledged' || a.status === 'investigating')
}

export function openIncidents(incidents: Incident[]): Incident[] {
  return incidents.filter((i) => i.status !== 'resolved' && i.status !== 'closed')
}
