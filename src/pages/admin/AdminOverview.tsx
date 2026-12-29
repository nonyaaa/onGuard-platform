import { Link } from 'react-router-dom'
import {
  Activity, ArrowRight, Bell, Bug, Building2, ChevronRight, LifeBuoy, Radar, Server, ShieldAlert, ShieldCheck,
  Clock,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { SeverityStackChart } from '../../components/charts'
import { CardHeader, EmptyState, InfoNote, PageHeader, SeverityBadge, ViewAllLink } from '../../components/ui'
import {
  activitySeries, assetName, buildEvents, orgName, orgScore, SEVERITY, SEVERITY_ORDER,
  withinPeriod,
} from '../../utils/security'
import { cx, timeAgo } from '../../utils/format'
import type { Severity } from '../../types'

const KIND_TONE: Record<string, string> = {
  Finding: 'bg-med-soft text-med', Alert: 'bg-crit-soft text-crit', Incident: 'bg-[#E4EDF4] text-navy',
}

export default function AdminOverview() {
  const { db } = useApp()

  const orgs = db.orgs
  const monitored = db.assets.filter((a) => a.status === 'monitored')
  const pendingAssets = db.assets.filter((a) => a.status === 'pending')
  const activeAlerts = db.alerts.filter((a) => a.status !== 'closed')
  const newAlerts = db.alerts.filter((a) => a.status === 'new')
  const openVulns = db.vulns.filter((v) => v.status === 'open' || v.status === 'in-progress')
  const criticalFindings = openVulns.filter((v) => v.severity === 'critical')
  const highFindings = openVulns.filter((v) => v.severity === 'high')
  const openInc = db.incidents.filter((i) => i.status !== 'resolved' && i.status !== 'closed')
  const awaitingInc = db.incidents.filter((i) => i.status === 'awaiting')
  const needsAttention = monitored.filter((a) => a.health !== 'healthy')
  const healthPct = monitored.length ? Math.round(((monitored.length - needsAttention.length) / monitored.length) * 100) : 0

  const series = activitySeries('onguard-ops-global', 14)
  const events = buildEvents(db)
  const events7 = events.filter((e) => withinPeriod(e.at, '7d')).length

  const queue = [
    ...openVulns.filter((v) => v.severity === 'critical' || v.severity === 'high').map((v) => ({
      id: v.id, to: '/admin/vulnerabilities', kind: 'Finding' as const, severity: v.severity, title: v.title,
      org: orgName(db, v.orgId), context: assetName(db, v.assetId), status: v.prioritized ? 'Prioritised' : 'Open', at: v.detectedAt,
    })),
    ...newAlerts.filter((a) => a.severity === 'critical' || a.severity === 'high').map((a) => ({
      id: a.id, to: '/admin/events', kind: 'Alert' as const, severity: a.severity, title: a.title,
      org: orgName(db, a.orgId), context: assetName(db, a.assetId), status: 'Unacknowledged', at: a.detectedAt,
    })),
    ...openInc.filter((i) => i.status === 'submitted' || i.status === 'investigating').map((i) => ({
      id: i.id, to: '/admin/incidents', kind: 'Incident' as const, severity: i.severity, title: i.title,
      org: orgName(db, i.orgId), context: i.ref, status: i.assignee ? 'Assigned' : 'Unassigned', at: i.updatedAt,
    })),
  ]
  const rank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 }
  queue.sort((a, b) => (rank[a.severity] - rank[b.severity]) || b.at.localeCompare(a.at))
  const topQueue = queue.slice(0, 6)

  const orgRows = orgs.map((o) => {
    const sc = orgScore(db, o.id)
    const active = db.alerts.filter((a) => a.orgId === o.id && a.status !== 'closed').length
    return { org: o, score: sc.score, active, monitored: sc.monitored }
  }).sort((a, b) => (a.score ?? 0) - (b.score ?? 0))

  const kpis = [
    { label: 'Customer organizations', value: orgs.length, hint: `${orgs.filter((o) => o.status === 'Active').length} active · ${orgs.filter((o) => o.status === 'Trial').length} trial`, icon: Building2, tone: 'bg-[#E4EDF4] text-navy' },
    { label: 'Monitored assets', value: monitored.length, hint: `${db.assets.length} registered in total`, icon: Server, tone: 'bg-teal-100 text-teal' },
    { label: 'Active alerts', value: activeAlerts.length, hint: `${newAlerts.length} not yet acknowledged`, icon: Bell, tone: 'bg-crit-soft text-crit' },
    { label: 'Critical findings', value: criticalFindings.length, hint: `${highFindings.length} high findings open`, icon: Bug, tone: 'bg-med-soft text-med' },
    { label: 'Open incidents', value: openInc.length, hint: `${awaitingInc.length} awaiting customer reply`, icon: LifeBuoy, tone: 'bg-[#E4EDF4] text-navy' },
    { label: 'Monitoring health', value: `${healthPct}%`, hint: `${needsAttention.length} asset${needsAttention.length === 1 ? '' : 's'} need attention`, icon: Activity, tone: healthPct >= 90 ? 'bg-[#E3F3EC] text-[#17694A]' : 'bg-med-soft text-med' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Operations Overview"
        subtitle="Platform-wide view of customer organizations, findings and alerts. OnGuard analysts use this workspace to prioritise work. Every organization and event here is fictional simulation data."
        actions={<span className="chip bg-[#FFF3DD] text-med ring-1 ring-[#F0D9AE]"><ShieldAlert size={13} aria-hidden />Internal · simulated data</span>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="kpi-label">{k.label}</p>
              <span className={cx('grid size-8 shrink-0 place-items-center rounded-[10px]', k.tone)}><k.icon size={16} aria-hidden /></span>
            </div>
            <p className="kpi-value !text-[26px]">{k.value}</p>
            <p className="mt-2 text-[11.5px] leading-4 text-muted">{k.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-8">
          <CardHeader title="Global security activity" hint="Simulated alerts raised across all customer organizations · last 14 days"
            action={<ViewAllLink to="/admin/events">Security events</ViewAllLink>} />
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold text-muted">
            {SEVERITY_ORDER.slice(0, 4).map((s) => (
              <span key={s} className="flex items-center gap-2"><span className="size-2.5 rounded-[3px]" style={{ background: SEVERITY[s].hex }} aria-hidden />{SEVERITY[s].label}</span>
            ))}
          </div>
          <div className="mt-4">
            <SeverityStackChart data={series} height={252} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 text-[12.5px] text-muted">
            <span><strong className="tnum mr-1.5 text-base font-extrabold text-navy">{events7}</strong>events in the last 7 days</span>
            <span><strong className="tnum mr-1.5 text-base font-extrabold text-navy">{series.reduce((s, p) => s + p.alerts, 0)}</strong>alerts raised in 14 days</span>
            <span><strong className="tnum mr-1.5 text-base font-extrabold text-navy">{pendingAssets.length}</strong>registrations waiting for review</span>
          </div>
        </section>

        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-4">
          <CardHeader title="Posture by organization" hint="Weakest scores first · simulated" action={<ViewAllLink to="/admin/organizations">All customers</ViewAllLink>} />
          <ul className="mt-2 divide-y divide-line">
            {orgRows.map(({ org, score, active }) => (
              <li key={org.id}>
                <Link to="/admin/organizations" state={{ orgId: org.id }}
                  className="flex w-full items-center gap-3 py-3.5 text-left transition hover:opacity-80">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-soft text-[12px] font-extrabold text-navy">
                    {org.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-bold text-navy">{org.name}</span>
                      <span className={cx('tnum text-[13px] font-extrabold', score === null ? 'text-muted' : score >= 85 ? 'text-[#17694A]' : 'text-med')}>{score ?? '—'}</span>
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E9F0F4]">
                        <span className={cx('block h-full rounded-full', score === null ? 'bg-info' : score >= 85 ? 'bg-teal' : score >= 70 ? 'bg-med' : 'bg-crit')} style={{ width: `${score ?? 0}%` }} />
                      </span>
                      <span className="shrink-0 text-[11px] font-medium text-muted">{active} active alert{active === 1 ? '' : 's'}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <InfoNote className="mt-3">Scores are derived from simulated findings per organization.</InfoNote>
        </section>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-7">
          <CardHeader title="Analyst priority queue" hint="Critical findings, unacknowledged alerts and incidents that need attention first" />
          {topQueue.length === 0 ? (
            <EmptyState compact icon={ShieldCheck} title="Queue is clear" text="No critical findings, high alerts or new incidents are waiting." />
          ) : (
            <ul className="mt-4 space-y-2">
              {topQueue.map((q) => (
                <li key={`${q.kind}_${q.id}`}>
                  <Link to={q.to} className="group flex items-start gap-3 rounded-xl border border-line p-3.5 transition hover:border-teal/50 hover:bg-soft/50">
                    <span className={cx('mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg text-[10px] font-bold', KIND_TONE[q.kind])}>
                      {q.kind === 'Finding' ? <Bug size={15} aria-hidden /> : q.kind === 'Alert' ? <Bell size={15} aria-hidden /> : <LifeBuoy size={15} aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[13.5px] font-bold text-navy group-hover:text-teal">{q.title}</span>
                        <SeverityBadge severity={q.severity} />
                      </span>
                      <span className="mt-1 block truncate text-[12px] text-muted">{q.org} · {q.context} · {timeAgo(q.at)}</span>
                    </span>
                    <span className="hidden shrink-0 items-center gap-1 text-[11.5px] font-semibold text-muted sm:flex">{q.status}<ChevronRight size={14} aria-hidden /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-4 text-[12px] font-bold">
            <Link to="/admin/vulnerabilities" className="text-teal hover:text-teal-600">Vulnerability oversight →</Link>
            <Link to="/admin/incidents" className="text-teal hover:text-teal-600">Incident response →</Link>
            <Link to="/admin/events" className="text-teal hover:text-teal-600">All security events →</Link>
          </div>
        </section>

        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-5">
          <CardHeader title="Pending asset registrations" hint="Customers waiting for approval before monitoring starts" action={<ViewAllLink to="/admin/assets">Asset oversight</ViewAllLink>} />
          {pendingAssets.length === 0 ? (
            <EmptyState compact icon={Clock} title="Nothing waiting" text="All asset registrations have been reviewed." />
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {pendingAssets.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-med-soft text-med"><Radar size={16} aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold text-navy">{a.name}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted">{orgName(db, a.orgId)} · <span className="mono">{a.target}</span></p>
                  </div>
                  <Link to="/admin/assets" className="btn-outline btn-sm shrink-0">Review<ArrowRight size={13} aria-hidden /></Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-xl bg-soft px-4 py-3 text-[12px] leading-5 text-muted">
            Registrations are only approved after the customer confirms ownership and authorization. Approving starts simulated monitoring for the demo.
          </div>
        </section>
      </div>
    </div>
  )
}
