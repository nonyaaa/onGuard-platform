import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, CircleCheck, Clock, Radar, RefreshCw, Save, Search, SlidersHorizontal,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { ActivityChart } from '../../components/charts'
import {
  CardHeader, EmptyState, InfoNote, KpiCard, PageHeader, SeverityBadge, StatusPill, Toggle, ViewAllLink,
} from '../../components/ui'
import {
  activitySeries, assetName, buildEvents, SEVERITY, withinPeriod,
} from '../../utils/security'
import { cx, fmtDateTime, timeAgo } from '../../utils/format'
import type { CheckResult, MonitoringConfig } from '../../types'

type Period = '24h' | '7d' | '30d' | 'all'

const DEFAULT_CONFIG: MonitoringConfig = {
  interval: '15m', checks: { availability: true, tls: true, headers: true, ports: true, dns: true }, updatedAt: new Date().toISOString(),
}

const CHECK_LABELS: { key: keyof MonitoringConfig['checks']; label: string; hint: string }[] = [
  { key: 'availability', label: 'Availability', hint: 'Is the asset reachable and responding?' },
  { key: 'tls', label: 'TLS and certificates', hint: 'Encryption settings and certificate expiry.' },
  { key: 'headers', label: 'HTTP security headers', hint: 'Browser protections on web responses.' },
  { key: 'ports', label: 'Port exposure', hint: 'Which services are reachable from the internet?' },
  { key: 'dns', label: 'DNS and email records', hint: 'Address records, SPF and DMARC.' },
]

const RESULT_META: Record<CheckResult, { label: string; cls: string }> = {
  passed: { label: 'Passed', cls: 'bg-[#E3F3EC] text-[#17694A]' },
  warning: { label: 'Warning', cls: 'bg-med-soft text-med' },
  failed: { label: 'Failed', cls: 'bg-crit-soft text-crit' },
}

function uptimeColor(u: number): string {
  if (u >= 99.9) return 'bg-[#2E9E74]'
  if (u >= 99.5) return 'bg-med'
  return 'bg-crit'
}

export default function Monitoring() {
  const { db, org, canEdit, updateMonitoring, toast } = useApp()
  const orgId = org?.id ?? ''
  const saved = db.monitoring[orgId] ?? DEFAULT_CONFIG
  const [draft, setDraft] = useState<MonitoringConfig>(() => ({ interval: saved.interval, checks: { ...saved.checks }, updatedAt: saved.updatedAt }))
  const [assetFilter, setAssetFilter] = useState('all')
  const [resultFilter, setResultFilter] = useState<'all' | CheckResult>('all')
  const [period, setPeriod] = useState<Period>('24h')
  const [query, setQuery] = useState('')

  const assets = db.assets.filter((a) => a.orgId === orgId)
  const monitored = assets.filter((a) => a.status === 'monitored')
  const pending = assets.filter((a) => a.status === 'pending')
  const checks = db.checks.filter((c) => c.orgId === orgId)
  const series = useMemo(() => activitySeries(`${orgId}-monitoring`, 14), [orgId])

  const filteredChecks = useMemo(() => {
    const q = query.trim().toLowerCase()
    return checks
      .filter((c) => {
        if (assetFilter !== 'all' && c.assetId !== assetFilter) return false
        if (resultFilter !== 'all' && c.result !== resultFilter) return false
        if (!withinPeriod(c.at, period)) return false
        if (q && !`${c.name} ${c.detail} ${assetName(db, c.assetId)}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => b.at.localeCompare(a.at))
  }, [checks, assetFilter, resultFilter, period, query, db])

  if (!org) return null

  const dirty = draft.interval !== saved.interval || JSON.stringify(draft.checks) !== JSON.stringify(saved.checks)
  const avgUptime = monitored.length ? monitored.reduce((s, a) => s + (a.uptime30 ?? 0), 0) / monitored.length : 0
  const last24 = checks.filter((c) => withinPeriod(c.at, '24h'))
  const warnings24 = last24.filter((c) => c.result === 'warning').length
  const failed24 = last24.filter((c) => c.result === 'failed').length
  const detected = buildEvents(db).filter((e) => e.orgId === org.id && (e.type === 'Alert' || e.type === 'Monitoring')).slice(0, 5)

  function saveConfig() {
    updateMonitoring({ interval: draft.interval, checks: { ...draft.checks }, updatedAt: new Date().toISOString() })
    toast('Monitoring configuration saved. It applies to the simulated checks in this demo.', 'success')
  }

  if (monitored.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader title="Security Monitoring" subtitle="How OnGuard watches your internet-facing assets. All checks and results in this prototype are simulated." />
        {pending.length > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-[#F2DDB8] bg-med-soft px-4 py-3 text-[13px] leading-5 text-med">
            <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
            <p><strong className="font-bold">{pending.length} asset{pending.length === 1 ? '' : 's'} waiting for verification.</strong> Monitoring starts as soon as an OnGuard analyst approves the registration.</p>
          </div>
        )}
        <div className="card p-6 sm:p-10">
          <EmptyState icon={Radar} title="Monitoring has not started yet"
            text="Once OnGuard approves your first registered asset, monitoring checks run on a schedule and the results appear on this page."
            action={<Link to="/app/assets" className="btn-primary">Go to My Assets</Link>} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Security Monitoring"
        subtitle="How OnGuard watches your internet-facing assets: availability, encryption, exposed services and more. Every check shown here is simulated." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Monitored assets" value={monitored.length} icon={Radar} tone="teal" hint={`Checks every ${saved.interval} (simulated)`} />
        <KpiCard label="Average 30-day uptime" value={`${avgUptime.toFixed(2)}%`} icon={Activity} tone="green" hint={`Across ${monitored.length} monitored asset${monitored.length === 1 ? '' : 's'}`} />
        <KpiCard label="Checks in last 24 h" value={last24.length} icon={CircleCheck} tone="navy" hint={`${warnings24} warning${warnings24 === 1 ? '' : 's'} · ${failed24} failed`} />
        <KpiCard label="Pending verification" value={pending.length} icon={Clock} tone="amber" hint="Monitoring starts after approval" />
      </div>

      {pending.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F2DDB8] bg-med-soft px-4 py-3 text-[13px] leading-5 text-med">
          <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p><strong className="font-bold">{pending.length} asset{pending.length === 1 ? '' : 's'} not monitored yet.</strong> {pending.map((p) => p.name).join(', ')} await{pending.length === 1 ? 's' : ''} OnGuard verification.</p>
        </div>
      )}

      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-5">
          <CardHeader title="Asset availability" hint="30-day uptime per monitored asset (simulated)" action={<ViewAllLink to="/app/assets">My Assets</ViewAllLink>} />
          <ul className="mt-4 space-y-4">
            {monitored.map((a) => {
              const u = a.uptime30 ?? 0
              return (
                <li key={a.id}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-bold text-navy">{a.name}</p>
                      <p className="mono mt-0.5 truncate text-[11.5px] text-muted">{a.target}</p>
                    </div>
                    <span className="tnum shrink-0 text-[13px] font-extrabold text-navy">{u.toFixed(2)}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E9F0F4]">
                    <div className={cx('h-full rounded-full transition-all', uptimeColor(u))} style={{ width: `${Math.max(4, Math.min(100, u))}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="mt-5 flex items-center gap-4 border-t border-line pt-3 text-[11.5px] font-medium text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#2E9E74]" aria-hidden />≥ 99.9%</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-med" aria-hidden />99.5–99.9%</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-crit" aria-hidden />below 99.5%</span>
          </div>
        </section>

        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-7">
          <CardHeader title="Monitoring activity" hint="Simulated checks and alerts across the last 14 days" />
          <div className="mt-3 flex flex-wrap items-center gap-5 text-[12px] font-semibold text-muted">
            <span className="flex items-center gap-2"><span className="h-1 w-4 rounded-full bg-teal" aria-hidden />Monitoring activity</span>
            <span className="flex items-center gap-2"><span className="h-1 w-4 rounded-full bg-navy" aria-hidden />Alerts raised</span>
          </div>
          <div className="mt-2">
            <ActivityChart data={series} height={238} />
          </div>
        </section>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <section className="card col-span-12 overflow-hidden xl:col-span-8">
          <div className="p-5 pb-4 sm:p-6 sm:pb-4">
            <CardHeader title="Recent checks" hint={`${filteredChecks.length} check${filteredChecks.length === 1 ? '' : 's'} shown · simulated results`} />
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[180px] flex-1">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
                <input type="search" className="field !py-2 !pl-9" placeholder="Search checks" aria-label="Search monitoring checks" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <select className="field !w-auto !py-2" aria-label="Filter checks by asset" value={assetFilter} onChange={(e) => setAssetFilter(e.target.value)}>
                <option value="all">All assets</option>
                {monitored.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <select className="field !w-auto !py-2" aria-label="Filter checks by result" value={resultFilter} onChange={(e) => setResultFilter(e.target.value as 'all' | CheckResult)}>
                <option value="all">All results</option>
                <option value="passed">Passed</option>
                <option value="warning">Warning</option>
                <option value="failed">Failed</option>
              </select>
              <select className="field !w-auto !py-2" aria-label="Filter checks by time period" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="all">All time</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto border-t border-line">
            {filteredChecks.length === 0 ? (
              <div className="p-5"><EmptyState compact icon={Search} title="No checks match your filters" text="Adjust the asset, result or time period filters." /></div>
            ) : (
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead className="border-b border-line bg-soft/70">
                  <tr>
                    <th scope="col" className="th">Check</th>
                    <th scope="col" className="th">Asset</th>
                    <th scope="col" className="th">Result</th>
                    <th scope="col" className="th">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredChecks.slice(0, 30).map((c) => (
                    <tr key={c.id} className="transition hover:bg-soft/50">
                      <td className="td">
                        <span className="block text-[13px] font-bold text-navy">{c.name}</span>
                        <span className="mt-0.5 block max-w-[340px] truncate text-[11.5px] text-muted" title={c.detail}>{c.detail}</span>
                      </td>
                      <td className="td text-[13px]">{assetName(db, c.assetId)}</td>
                      <td className="td"><StatusPill label={RESULT_META[c.result].label} cls={RESULT_META[c.result].cls} dot /></td>
                      <td className="td whitespace-nowrap">
                        <span className="block text-[13px] text-ink">{timeAgo(c.at)}</span>
                        <span className="block text-[11.5px] text-muted">{c.durationMs} ms</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {filteredChecks.length > 30 && <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Showing the 30 most recent of {filteredChecks.length} checks.</p>}
        </section>

        <div className="col-span-12 space-y-5 xl:col-span-4">
          <section className="card p-5 sm:p-6">
            <CardHeader title="Monitoring configuration" hint="Applies to simulated checks" action={<span className="grid size-8 place-items-center rounded-lg bg-soft text-navy"><SlidersHorizontal size={15} aria-hidden /></span>} />
            <div className="mt-4">
              <p className="label">Check frequency</p>
              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Check frequency">
                {(['5m', '15m', '30m', '1h'] as const).map((iv) => {
                  const active = draft.interval === iv
                  return (
                    <button key={iv} type="button" aria-pressed={active} disabled={!canEdit} onClick={() => setDraft((d) => ({ ...d, interval: iv }))}
                      className={cx('cursor-pointer rounded-[10px] border px-2 py-2 text-[12.5px] font-bold transition disabled:cursor-not-allowed disabled:opacity-60',
                        active ? 'border-teal bg-teal-100 text-teal' : 'border-line bg-white text-muted hover:border-teal/50 hover:text-navy')}>
                      {iv}
                    </button>
                  )
                })}
              </div>
            </div>
            <ul className="mt-5 space-y-3.5">
              {CHECK_LABELS.map((c) => (
                <li key={c.key} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-navy">{c.label}</p>
                    <p className="mt-0.5 text-[11.5px] leading-4 text-muted">{c.hint}</p>
                  </div>
                  <Toggle label={`Toggle ${c.label} checks`} checked={draft.checks[c.key]} disabled={!canEdit}
                    onChange={(v) => setDraft((d) => ({ ...d, checks: { ...d.checks, [c.key]: v } }))} />
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[11.5px] text-muted">
                {dirty ? 'Unsaved changes' : <>Last saved {timeAgo(saved.updatedAt)}</>}
              </p>
              <div className="flex items-center gap-2">
                {dirty && (
                  <button type="button" className="btn-ghost btn-sm" onClick={() => setDraft({ interval: saved.interval, checks: { ...saved.checks }, updatedAt: saved.updatedAt })}>
                    <RefreshCw size={14} aria-hidden />Discard
                  </button>
                )}
                <button type="button" className="btn-primary btn-sm" disabled={!dirty || !canEdit} onClick={saveConfig}>
                  <Save size={14} aria-hidden />Save changes
                </button>
              </div>
            </div>
            {!canEdit && <p className="mt-3 text-[11.5px] text-muted">Your role is read-only (Security Viewer).</p>}
          </section>

          <section className="card p-5 sm:p-6">
            <CardHeader title="Detected security events" hint="Newest simulated alerts and check warnings" />
            {detected.length === 0 ? (
              <p className="mt-4 text-[13px] text-muted">No events recorded yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {detected.map((e) => (
                  <li key={e.id} className="flex items-start gap-2.5 py-3">
                    <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', SEVERITY[e.severity].dot)} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-navy">{e.title}</p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted">{assetName(db, e.assetId)} · {timeAgo(e.at)}</p>
                    </div>
                    <SeverityBadge severity={e.severity} />
                  </li>
                ))}
              </ul>
            )}
            <Link to="/app/alerts" className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-teal hover:text-teal-600">Open Threat Alerts</Link>
          </section>
        </div>
      </div>

      <InfoNote>
        Monitoring checks, uptime figures and configuration changes are simulated in this prototype. No network requests are made to the assets listed. Last configuration update: {fmtDateTime(saved.updatedAt)}.
      </InfoNote>
    </div>
  )
}
