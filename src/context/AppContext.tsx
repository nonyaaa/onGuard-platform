import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CircleCheck, Info, ShieldAlert } from 'lucide-react'
import type {
  Asset, AssetType, Database, Incident, IncidentStatus, MonitoringConfig, NotificationSettings,
  Organization, PlanId, Report, Role, Severity, TimelineEntry, User, VulnStatus, Vulnerability,
} from '../types'
import { DB_VERSION, freshDatabase } from '../data/seed'
import { orgScore, severityCounts } from '../utils/security'
import { periodOf } from '../utils/format'

const DB_KEY = 'onguard-platform-db-v4'
const SESSION_KEY = 'onguard-platform-session-v1'

type ToastTone = 'success' | 'info' | 'error'
interface ToastItem { id: number; message: string; tone: ToastTone }

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function loadDb(): Database {
  try {
    const raw = window.localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Database
      if (parsed && parsed.version === DB_VERSION && Array.isArray(parsed.orgs)) return parsed
    }
  } catch { /* use fresh data */ }
  return freshDatabase()
}

function loadSession(): string | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { userId?: string }
    return parsed.userId ?? null
  } catch {
    return null
  }
}

export interface NewIncidentInput {
  title: string
  category: string
  description: string
  assetId: string | null
  severity: Severity
  contactName: string
  contactEmail: string
  contactPhone: string
}

interface AppContextValue {
  db: Database
  user: User | null
  org: Organization | null
  canEdit: boolean
  toasts: ToastItem[]
  toast: (message: string, tone?: ToastTone) => void
  dismissToast: (id: number) => void
  login: (email: string, password: string) => { ok: true; role: Role } | { ok: false; error: string }
  logout: () => void
  register: (input: { name: string; email: string; password: string }) => { ok: true } | { ok: false; error: string }
  completeOnboarding: (input: {
    name: string; industry: string; location: string; website: string; address: string; description: string;
    contactName: string; contactPhone: string; plan: PlanId
  }) => void
  addAsset: (input: { name: string; type: AssetType; target: string; description: string }) => void
  reviewAsset: (assetId: string, decision: 'approve' | 'reject') => void
  setVulnStatus: (vulnId: string, status: VulnStatus, resolution?: string) => void
  acknowledgeAlert: (alertId: string) => void
  createIncident: (input: NewIncidentInput) => Incident
  addIncidentReply: (incidentId: string, text: string) => void
  updateIncident: (incidentId: string, patch: { status?: IncidentStatus; assignee?: string | null }) => void
  addIncidentEntry: (incidentId: string, kind: 'note' | 'update' | 'resolution', text: string) => void
  updateNotifications: (settings: NotificationSettings) => void
  updateMonitoring: (config: MonitoringConfig) => void
  updateOrgProfile: (patch: Partial<Organization>) => void
  inviteMember: (input: { name: string; email: string; role: Role; title: string }) => { ok: boolean; error?: string }
  updateMemberRole: (userId: string, role: Role) => void
  removeMember: (userId: string) => void
  changePassword: (current: string, next: string) => { ok: boolean; error?: string }
  adminUpdateVuln: (vulnId: string, patch: Partial<Pick<Vulnerability, 'status' | 'assignedTo' | 'prioritized' | 'note' | 'resolution'>>) => void
  adminUpdateOrg: (orgId: string, patch: Partial<Organization>) => void
  generateReport: (orgId: string, periodKey: string, periodLabel: string, status?: 'draft' | 'published') => Report | null
  setReportStatus: (reportId: string, status: 'draft' | 'published') => void
  resetDemo: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(loadDb)
  const [userId, setUserId] = useState<string | null>(loadSession)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastId = useRef(0)

  useEffect(() => {
    try { window.localStorage.setItem(DB_KEY, JSON.stringify(db)) } catch { /* storage may be full or blocked */ }
  }, [db])

  useEffect(() => {
    try {
      if (userId) window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }))
      else window.localStorage.removeItem(SESSION_KEY)
    } catch { /* ignore */ }
  }, [userId])

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id))
  }, [])

  const toast = useCallback((message: string, tone: ToastTone = 'success') => {
    toastId.current += 1
    const id = toastId.current
    setToasts((t) => [...t.slice(-3), { id, message, tone }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])

  const user = useMemo(() => db.users.find((u) => u.id === userId) ?? null, [db.users, userId])
  const org = useMemo(() => db.orgs.find((o) => o.id === user?.orgId) ?? null, [db.orgs, user])
  const canEdit = user?.role === 'owner' || user?.role === 'admin' || user?.role === 'platform_admin'

  const login: AppContextValue['login'] = useCallback((email, password) => {
    const found = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
    if (!found || found.password !== password) return { ok: false, error: 'Email or password is not correct.' }
    if (found.status !== 'active') return { ok: false, error: 'This account is not active yet. Ask the organization owner for access.' }
    setUserId(found.id)
    return { ok: true, role: found.role }
  }, [db.users])

  const logout = useCallback(() => setUserId(null), [])

  const register: AppContextValue['register'] = useCallback((input) => {
    const email = input.email.trim().toLowerCase()
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, error: 'An account with this email already exists. Try signing in.' }
    }
    const newUser: User = {
      id: uid('u'), name: input.name.trim(), email: input.email.trim(), password: input.password, role: 'owner',
      orgId: null, title: 'Organization Owner', status: 'active', joinedAt: new Date().toISOString(),
    }
    setDb((prev) => ({ ...prev, users: [...prev.users, newUser] }))
    setUserId(newUser.id)
    return { ok: true }
  }, [db.users])

  const completeOnboarding: AppContextValue['completeOnboarding'] = useCallback((input) => {
    if (!user) return
    const now = new Date()
    const orgId = uid('org')
    const newOrg: Organization = {
      id: orgId, name: input.name.trim(), industry: input.industry, location: input.location.trim(),
      address: input.address.trim(), website: input.website.trim(), description: input.description.trim(),
      plan: input.plan, status: 'Trial', onboarding: 100, joinedAt: now.toISOString(),
      renewalAt: new Date(now.getTime() + 14 * 86400000).toISOString(),
      contactName: input.contactName.trim(), contactEmail: user.email, contactPhone: input.contactPhone.trim(),
    }
    setDb((prev) => ({
      ...prev,
      orgs: [...prev.orgs, newOrg],
      users: prev.users.map((u) => (u.id === user.id ? { ...u, orgId } : u)),
      monitoring: {
        ...prev.monitoring,
        [orgId]: { interval: '15m', checks: { availability: true, tls: true, headers: true, ports: true, dns: true }, updatedAt: now.toISOString() },
      },
      notifications: {
        ...prev.notifications,
        [orgId]: {
          email: { enabled: true, address: user.email, severity: 'all' },
          telegram: { enabled: false, connected: false, handle: '', severity: 'critical' },
          sms: { enabled: false, phone: '', severity: 'critical' },
        },
      },
    }))
  }, [user])

  const addAsset: AppContextValue['addAsset'] = useCallback((input) => {
    if (!user?.orgId) return
    const now = new Date().toISOString()
    const asset: Asset = {
      id: uid('a'), orgId: user.orgId, name: input.name.trim(), type: input.type, target: input.target.trim(),
      description: input.description.trim(), status: 'pending', health: 'unknown', lastChecked: null,
      uptime30: null, responseMs: null, createdAt: now, approvedAt: null,
    }
    setDb((prev) => ({ ...prev, assets: [...prev.assets, asset] }))
  }, [user])

  const reviewAsset: AppContextValue['reviewAsset'] = useCallback((assetId, decision) => {
    const now = new Date().toISOString()
    setDb((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => {
        if (a.id !== assetId) return a
        if (decision === 'approve') {
          return {
            ...a, status: 'monitored', health: 'healthy', lastChecked: now, uptime30: 100, responseMs: 300 + Math.round(Math.random() * 180), approvedAt: now,
          }
        }
        return { ...a, status: 'rejected', health: 'unknown', approvedAt: null }
      }),
    }))
  }, [])

  const setVulnStatus: AppContextValue['setVulnStatus'] = useCallback((vulnId, status, resolution) => {
    const now = new Date().toISOString()
    setDb((prev) => ({
      ...prev,
      vulns: prev.vulns.map((v) => {
        if (v.id !== vulnId) return v
        const next: Vulnerability = { ...v, status, statusChangedAt: now }
        if (status === 'resolved') next.resolution = resolution?.trim() || v.resolution || 'Marked as resolved by the customer (demo).'
        if (status === 'open' || status === 'in-progress') next.resolution = null
        return next
      }),
    }))
  }, [])

  const acknowledgeAlert: AppContextValue['acknowledgeAlert'] = useCallback((alertId) => {
    const now = new Date().toISOString()
    setDb((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === alertId && a.status === 'new' ? { ...a, status: 'acknowledged', acknowledgedAt: now } : a)),
    }))
  }, [])

  const createIncident: AppContextValue['createIncident'] = useCallback((input) => {
    const now = new Date().toISOString()
    const actor = user?.name ?? 'Customer'
    const incident: Incident = {
      id: uid('inc'), ref: `INC-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 8999))}`,
      orgId: user?.orgId ?? '', assetId: input.assetId, title: input.title.trim(), category: input.category,
      description: input.description.trim(), severity: input.severity, status: 'submitted', source: 'customer',
      contactName: input.contactName.trim(), contactEmail: input.contactEmail.trim(), contactPhone: input.contactPhone.trim(),
      createdAt: now, updatedAt: now, assignee: null, resolution: null,
      timeline: [{ id: uid('tl'), at: now, actor, kind: 'system', text: 'Incident report submitted through the customer portal.' }],
    }
    setDb((prev) => ({ ...prev, incidents: [incident, ...prev.incidents] }))
    return incident
  }, [user])

  const appendTimeline = useCallback((incidentId: string, entry: Omit<TimelineEntry, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      incidents: prev.incidents.map((i) => (i.id === incidentId
        ? { ...i, updatedAt: entry.at, timeline: [...i.timeline, { ...entry, id: uid('tl') }] }
        : i)),
    }))
  }, [])

  const addIncidentReply: AppContextValue['addIncidentReply'] = useCallback((incidentId, text) => {
    appendTimeline(incidentId, { at: new Date().toISOString(), actor: user?.name ?? 'Customer', kind: 'customer', text })
  }, [appendTimeline, user])

  const updateIncident: AppContextValue['updateIncident'] = useCallback((incidentId, patch) => {
    const now = new Date().toISOString()
    setDb((prev) => ({
      ...prev,
      incidents: prev.incidents.map((i) => {
        if (i.id !== incidentId) return i
        const entries: TimelineEntry[] = []
        if (patch.status && patch.status !== i.status) {
          const labels: Record<IncidentStatus, string> = {
            submitted: 'Submitted', investigating: 'Under investigation', awaiting: 'Awaiting customer', resolved: 'Resolved', closed: 'Closed',
          }
          entries.push({ id: uid('tl'), at: now, actor: user?.name ?? 'OnGuard', kind: 'status', text: `Status changed to ${labels[patch.status]}.` })
        }
        if (patch.assignee !== undefined && patch.assignee !== i.assignee) {
          entries.push({
            id: uid('tl'), at: now, actor: user?.name ?? 'OnGuard', kind: 'note',
            text: patch.assignee ? `Assigned to ${patch.assignee}.` : 'Assignment removed.',
          })
        }
        return { ...i, ...patch, updatedAt: entries.length ? now : i.updatedAt, timeline: [...i.timeline, ...entries] }
      }),
    }))
  }, [user])

  const addIncidentEntry: AppContextValue['addIncidentEntry'] = useCallback((incidentId, kind, text) => {
    const now = new Date().toISOString()
    setDb((prev) => ({
      ...prev,
      incidents: prev.incidents.map((i) => (i.id === incidentId
        ? {
          ...i, updatedAt: now, resolution: kind === 'resolution' ? text : i.resolution,
          timeline: [...i.timeline, { id: uid('tl'), at: now, actor: user?.name ?? 'OnGuard', kind, text }],
        }
        : i)),
    }))
  }, [user])

  const updateNotifications: AppContextValue['updateNotifications'] = useCallback((settings) => {
    if (!org) return
    setDb((prev) => ({ ...prev, notifications: { ...prev.notifications, [org.id]: settings } }))
  }, [org])

  const updateMonitoring: AppContextValue['updateMonitoring'] = useCallback((config) => {
    if (!org) return
    setDb((prev) => ({ ...prev, monitoring: { ...prev.monitoring, [org.id]: config } }))
  }, [org])

  const updateOrgProfile: AppContextValue['updateOrgProfile'] = useCallback((patch) => {
    if (!org) return
    setDb((prev) => ({ ...prev, orgs: prev.orgs.map((o) => (o.id === org.id ? { ...o, ...patch } : o)) }))
  }, [org])

  const inviteMember: AppContextValue['inviteMember'] = useCallback((input) => {
    if (!user?.orgId) return { ok: false, error: 'No organization.' }
    const email = input.email.trim().toLowerCase()
    if (db.users.some((u) => u.orgId === user.orgId && u.email.toLowerCase() === email)) {
      return { ok: false, error: 'A team member with this email already exists.' }
    }
    const member: User = {
      id: uid('u'), name: input.name.trim(), email: input.email.trim(), password: 'Demo123!', role: input.role,
      orgId: user.orgId, title: input.title.trim() || 'Team member', status: 'invited', joinedAt: new Date().toISOString(),
    }
    setDb((prev) => ({ ...prev, users: [...prev.users, member] }))
    return { ok: true }
  }, [db.users, user])

  const updateMemberRole: AppContextValue['updateMemberRole'] = useCallback((memberId, role) => {
    setDb((prev) => ({ ...prev, users: prev.users.map((u) => (u.id === memberId ? { ...u, role } : u)) }))
  }, [])

  const removeMember: AppContextValue['removeMember'] = useCallback((memberId) => {
    setDb((prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== memberId) }))
  }, [])

  const changePassword: AppContextValue['changePassword'] = useCallback((current, next) => {
    if (!user) return { ok: false, error: 'Not signed in.' }
    if (user.password !== current) return { ok: false, error: 'The current password is not correct.' }
    setDb((prev) => ({ ...prev, users: prev.users.map((u) => (u.id === user.id ? { ...u, password: next } : u)) }))
    return { ok: true }
  }, [user])

  const adminUpdateVuln: AppContextValue['adminUpdateVuln'] = useCallback((vulnId, patch) => {
    const now = new Date().toISOString()
    setDb((prev) => ({
      ...prev,
      vulns: prev.vulns.map((v) => {
        if (v.id !== vulnId) return v
        const next: Vulnerability = { ...v, ...patch }
        if (patch.status && patch.status !== v.status) {
          next.statusChangedAt = now
          if (patch.status === 'resolved') next.resolution = patch.resolution?.trim() || patch.note?.trim() || v.resolution || 'Remediation verified by OnGuard (demo).'
        }
        return next
      }),
    }))
  }, [])

  const adminUpdateOrg: AppContextValue['adminUpdateOrg'] = useCallback((orgId, patch) => {
    setDb((prev) => ({ ...prev, orgs: prev.orgs.map((o) => (o.id === orgId ? { ...o, ...patch } : o)) }))
  }, [])

  const generateReport: AppContextValue['generateReport'] = useCallback((orgId, periodKey, periodLabel, status = 'draft') => {
    const target = db.orgs.find((o) => o.id === orgId)
    if (!target) return null
    const sc = orgScore(db, orgId)
    const orgVulns = db.vulns.filter((v) => v.orgId === orgId)
    const breakdown = severityCounts(orgVulns)
    const openV = orgVulns.filter((v) => v.status === 'open' || v.status === 'in-progress')
    const resolved = orgVulns.filter((v) => v.status === 'resolved')
    const assets = db.assets.filter((a) => a.orgId === orgId)
    const score = sc.score ?? 0
    const topRecs = openV
      .slice()
      .sort((a, b) => ['critical', 'high', 'medium', 'low', 'info'].indexOf(a.severity) - ['critical', 'high', 'medium', 'low', 'info'].indexOf(b.severity))
      .slice(0, 4)
      .map((v) => v.recommendation)
    const report: Report = {
      id: `rep_${orgId}_${periodKey}`, orgId, period: periodKey, periodLabel,
      generatedAt: new Date().toISOString(), status, score,
      summary: `This demonstration report was generated by an OnGuard analyst from the current simulated data for ${target.name}. The security score stands at ${score} out of 100 with ${openV.length} open finding${openV.length === 1 ? '' : 's'} and ${sc.newAlerts} unacknowledged alert${sc.newAlerts === 1 ? '' : 's'}. All figures are illustrative and are not the result of a real security assessment.`,
      highlights: [
        `${assets.filter((a) => a.status === 'monitored').length} of ${assets.length} registered asset${assets.length === 1 ? '' : 's'} under continuous monitoring.`,
        ...openV.slice(0, 2).map((v) => `Open finding: ${v.title} (${v.severity}).`),
        resolved.length ? `${resolved.length} finding${resolved.length === 1 ? '' : 's'} resolved to date.` : 'No findings have been resolved yet.',
      ],
      recommendations: topRecs.length ? topRecs : ['Keep monitoring in place and review new findings as they arrive.'],
      riskSummary: sc.criticalOpen > 0
        ? 'Overall risk is assessed as Moderate to High. Open critical findings should be addressed first; the score is expected to improve as they are closed (simulated estimate).'
        : 'Overall risk is assessed as Low to Moderate based on the simulated findings in this demonstration environment.',
      breakdown,
      metrics: {
        assets: assets.length,
        monitored: assets.filter((a) => a.status === 'monitored').length,
        openFindings: openV.length,
        resolvedFindings: resolved.length,
        alerts: db.alerts.filter((a) => a.orgId === orgId).length,
      },
    }
    setDb((prev) => ({ ...prev, reports: [report, ...prev.reports.filter((r) => r.id !== report.id)] }))
    return report
  }, [db])

  const setReportStatus: AppContextValue['setReportStatus'] = useCallback((reportId, status) => {
    setDb((prev) => ({ ...prev, reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)) }))
  }, [])

  const resetDemo = useCallback(() => {
    const fresh = freshDatabase()
    setDb(fresh)
    setUserId(null)
  }, [])

  const value: AppContextValue = {
    db, user, org, canEdit, toasts, toast, dismissToast, login, logout, register, completeOnboarding, addAsset, reviewAsset,
    setVulnStatus, acknowledgeAlert, createIncident, addIncidentReply, updateIncident, addIncidentEntry, updateNotifications,
    updateMonitoring, updateOrgProfile, inviteMember, updateMemberRole, removeMember, changePassword, adminUpdateVuln,
    adminUpdateOrg, generateReport, setReportStatus, resetDemo,
  }

  return <AppContext.Provider value={value}>{children}<Toaster /></AppContext.Provider>
}

/* Re-exported helper so pages can build a report period for "now". */
export function currentPeriod(): { key: string; label: string } {
  return periodOf(new Date())
}

function Toaster() {
  const ctx = useContext(AppContext)
  if (!ctx) return null
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[120] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
      {ctx.toasts.map((t) => (
        <div key={t.id} role="status"
          className="toast-in pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink shadow-xl shadow-navy/10">
          {t.tone === 'success' && <CircleCheck size={18} className="mt-0.5 shrink-0 text-teal" aria-hidden />}
          {t.tone === 'info' && <Info size={18} className="mt-0.5 shrink-0 text-[#2C6E9B]" aria-hidden />}
          {t.tone === 'error' && <ShieldAlert size={18} className="mt-0.5 shrink-0 text-crit" aria-hidden />}
          <p className="flex-1 leading-5">{t.message}</p>
          <button type="button" onClick={() => ctx.dismissToast(t.id)} className="rounded p-0.5 text-muted hover:bg-soft hover:text-navy" aria-label="Dismiss message">
            <span aria-hidden className="block text-base leading-none">×</span>
          </button>
        </div>
      ))}
    </div>
  )
}
