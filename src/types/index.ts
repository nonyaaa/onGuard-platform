export type Role = 'owner' | 'admin' | 'viewer' | 'platform_admin'
export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'
export type PlanId = 'Essential' | 'Professional' | 'Enterprise'
export type OrgStatus = 'Active' | 'Trial' | 'Suspended'
export type AssetType = 'Website' | 'Web Application' | 'API' | 'Server' | 'Mail Server'
export type AssetStatus = 'monitored' | 'pending' | 'rejected'
export type AssetHealth = 'healthy' | 'degraded' | 'at-risk' | 'offline' | 'unknown'
export type VulnStatus = 'open' | 'in-progress' | 'resolved' | 'accepted-risk'
export type AlertStatus = 'new' | 'acknowledged' | 'investigating' | 'closed'
export type IncidentStatus = 'submitted' | 'investigating' | 'awaiting' | 'resolved' | 'closed'
export type IncidentSource = 'customer' | 'monitoring'
export type NotificationSeverity = 'critical' | 'high' | 'all'
export type CheckResult = 'passed' | 'warning' | 'failed'
export type TimelineKind = 'status' | 'note' | 'update' | 'resolution' | 'customer' | 'system'

export interface Organization {
  id: string
  name: string
  industry: string
  location: string
  address: string
  website: string
  description: string
  plan: PlanId
  status: OrgStatus
  onboarding: number
  joinedAt: string
  renewalAt: string
  contactName: string
  contactEmail: string
  contactPhone: string
}

export interface User {
  id: string
  name: string
  email: string
  password: string
  role: Role
  orgId: string | null
  title: string
  status: 'active' | 'invited'
  joinedAt: string
}

export interface Asset {
  id: string
  orgId: string
  name: string
  type: AssetType
  target: string
  description: string
  status: AssetStatus
  health: AssetHealth
  lastChecked: string | null
  uptime30: number | null
  responseMs: number | null
  createdAt: string
  approvedAt: string | null
}

export interface Vulnerability {
  id: string
  orgId: string
  assetId: string
  title: string
  severity: Severity
  status: VulnStatus
  category: string
  detectedAt: string
  statusChangedAt: string | null
  description: string
  impact: string
  recommendation: string
  resolution: string | null
  assignedTo: string | null
  prioritized: boolean
  note: string | null
}

export interface Alert {
  id: string
  orgId: string
  assetId: string
  title: string
  severity: Severity
  source: string
  status: AlertStatus
  detectedAt: string
  acknowledgedAt: string | null
  description: string
  nextStep: string
  evidence: string[]
}

export interface TimelineEntry {
  id: string
  at: string
  actor: string
  kind: TimelineKind
  text: string
}

export interface Incident {
  id: string
  ref: string
  orgId: string
  assetId: string | null
  title: string
  category: string
  description: string
  severity: Severity
  status: IncidentStatus
  source: IncidentSource
  contactName: string
  contactEmail: string
  contactPhone: string
  createdAt: string
  updatedAt: string
  assignee: string | null
  resolution: string | null
  timeline: TimelineEntry[]
}

export interface Report {
  id: string
  orgId: string
  period: string
  periodLabel: string
  generatedAt: string
  status: 'published' | 'draft'
  score: number
  summary: string
  highlights: string[]
  recommendations: string[]
  riskSummary: string
  breakdown: Record<Severity, number>
  metrics: {
    assets: number
    monitored: number
    openFindings: number
    resolvedFindings: number
    alerts: number
  }
}

export interface Check {
  id: string
  orgId: string
  assetId: string
  name: string
  result: CheckResult
  at: string
  detail: string
  durationMs: number
}

export interface MonitoringConfig {
  interval: '5m' | '15m' | '30m' | '1h'
  checks: {
    availability: boolean
    tls: boolean
    headers: boolean
    ports: boolean
    dns: boolean
  }
  updatedAt: string
}

export interface NotificationSettings {
  email: { enabled: boolean; address: string; severity: NotificationSeverity }
  telegram: { enabled: boolean; connected: boolean; handle: string; severity: NotificationSeverity }
  sms: { enabled: boolean; phone: string; severity: NotificationSeverity }
}

export interface SecurityEvent {
  id: string
  orgId: string
  assetId: string | null
  type: 'Alert' | 'Finding' | 'Monitoring' | 'Incident'
  title: string
  severity: Severity
  at: string
  status: string
  detail: string
}

export interface Database {
  version: number
  seededAt: string
  orgs: Organization[]
  users: User[]
  assets: Asset[]
  vulns: Vulnerability[]
  alerts: Alert[]
  incidents: Incident[]
  reports: Report[]
  checks: Check[]
  monitoring: Record<string, MonitoringConfig>
  notifications: Record<string, NotificationSettings>
}

export interface Session {
  userId: string
}
