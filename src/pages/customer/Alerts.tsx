import { useMemo, useState } from 'react'
import { Bell, Check, ChevronRight, CircleCheck, Clock, Search, ShieldAlert } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, InfoNote, KpiCard, Meta, PageHeader, SeverityBadge, StatusPill,
} from '../../components/ui'
import { ALERT_STATUS, assetName, SEVERITY, SEVERITY_ORDER } from '../../utils/security'
import { fmtDateTime, timeAgo } from '../../utils/format'
import type { AlertStatus, Severity } from '../../types'

export default function Alerts() {
  const { db, org, canEdit, acknowledgeAlert, toast } = useApp()
  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState<'all' | Severity>('all')
  const [status, setStatus] = useState<'all' | AlertStatus>('all')
  const [assetFilter, setAssetFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  if (!org) return null

  const assets = db.assets.filter((a) => a.orgId === org.id)
  const alerts = db.alerts.filter((a) => a.orgId === org.id)
  const selected = alerts.find((a) => a.id === selectedId) ?? null

  const count = (s: AlertStatus) => alerts.filter((a) => a.status === s).length
  const activeCount = alerts.filter((a) => a.status !== 'closed').length

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return alerts
      .filter((a) => {
        if (severity !== 'all' && a.severity !== severity) return false
        if (status !== 'all' && a.status !== status) return false
        if (assetFilter !== 'all' && a.assetId !== assetFilter) return false
        if (q && !`${a.title} ${a.source} ${a.description} ${assetName(db, a.assetId)}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => {
        if (a.status === 'new' && b.status !== 'new') return -1
        if (b.status === 'new' && a.status !== 'new') return 1
        return b.detectedAt.localeCompare(a.detectedAt)
      })
  }, [alerts, query, severity, status, assetFilter, db])

  function acknowledge() {
    if (!selected) return
    acknowledgeAlert(selected.id)
    toast('Alert acknowledged. Your security score is updated in this demo.', 'success')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Threat Alerts"
        subtitle="Security events raised by OnGuard monitoring for your assets. Each alert shows its source, the affected asset and the recommended next step. All alerts are simulated." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="New alerts" value={count('new')} icon={Bell} tone="red" hint="Not yet acknowledged" />
        <KpiCard label="Acknowledged" value={count('acknowledged')} icon={CircleCheck} tone="teal" hint="Seen by your team" />
        <KpiCard label="Closed" value={count('closed')} icon={Check} tone="slate" hint="Resolved alert history" />
        <KpiCard label="Active alerts" value={activeCount} icon={ShieldAlert} tone="navy" hint="New, acknowledged or under investigation" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search alerts, sources or assets" aria-label="Search alerts"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by severity" value={severity} onChange={(e) => setSeverity(e.target.value as 'all' | Severity)}>
          <option value="all">All severities</option>
          {SEVERITY_ORDER.map((s) => <option key={s} value={s}>{SEVERITY[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as 'all' | AlertStatus)}>
          <option value="all">All statuses</option>
          {(Object.keys(ALERT_STATUS) as AlertStatus[]).map((s) => <option key={s} value={s}>{ALERT_STATUS[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by asset" value={assetFilter} onChange={(e) => setAssetFilter(e.target.value)}>
          <option value="all">All assets</option>
          {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={alerts.length === 0 ? ShieldAlert : Search} title={alerts.length === 0 ? 'No alerts yet' : 'No alerts match your filters'}
              text={alerts.length === 0 ? 'When simulated monitoring detects unusual activity, alerts will appear here.' : 'Try a different search term, or clear the severity, status and asset filters.'} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Alert</th>
                  <th scope="col" className="th">Severity</th>
                  <th scope="col" className="th">Asset</th>
                  <th scope="col" className="th">Detected</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th"><span className="sr-only">Open details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((a) => (
                  <tr key={a.id} onClick={() => setSelectedId(a.id)} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(a.id) }} className="cursor-pointer text-left">
                        <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{a.title}</span>
                        <span className="mt-0.5 block text-[11.5px] text-muted">{a.source}</span>
                      </button>
                    </td>
                    <td className="td"><SeverityBadge severity={a.severity} /></td>
                    <td className="td text-[13px]">{assetName(db, a.assetId)}</td>
                    <td className="td whitespace-nowrap">
                      <span className="block text-[13px] font-medium text-ink">{fmtDateTime(a.detectedAt)}</span>
                      <span className="block text-[11.5px] text-muted">{timeAgo(a.detectedAt)}</span>
                    </td>
                    <td className="td"><StatusPill label={ALERT_STATUS[a.status].label} cls={ALERT_STATUS[a.status].cls} dot /></td>
                    <td className="td text-right"><ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {filtered.length > 0 && <p className="text-[12px] font-medium text-muted">Showing {filtered.length} of {alerts.length} simulated alerts. New alerts appear first.</p>}

      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.title ?? ''} width="max-w-xl"
        eyebrow={selected && <><SeverityBadge severity={selected.severity} /><StatusPill label={ALERT_STATUS[selected.status].label} cls={ALERT_STATUS[selected.status].cls} dot /></>}
        subtitle={selected && <>{assetName(db, selected.assetId)} · Detected {fmtDateTime(selected.detectedAt)}</>}
        footer={selected && (
          <>
            {selected.status === 'new' && canEdit && (
              <>
                <span className="mr-auto hidden text-[11.5px] text-muted sm:block">Acknowledging tells OnGuard your team has seen this alert.</span>
                <button type="button" className="btn-primary" onClick={acknowledge}><Check size={16} aria-hidden />Acknowledge alert</button>
              </>
            )}
            {selected.status === 'new' && !canEdit && <p className="mr-auto text-[12.5px] text-muted">Your role is read-only (Security Viewer). Ask an owner or administrator to acknowledge alerts.</p>}
            {selected.status === 'acknowledged' && (
              <p className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
                <Clock size={15} className="shrink-0 text-teal" aria-hidden />
                Acknowledged{selected.acknowledgedAt ? ` ${timeAgo(selected.acknowledgedAt)}` : ''}. An OnGuard analyst continues to review the activity.
              </p>
            )}
            {selected.status === 'investigating' && <p className="mr-auto text-[12.5px] text-muted">An OnGuard analyst is investigating this alert and will update it as work continues.</p>}
            {selected.status === 'closed' && <p className="mr-auto text-[12.5px] text-muted">This alert is closed. No further action is needed.</p>}
          </>
        )}>
        {selected && (
          <div className="space-y-6">
            <InfoNote>Simulated demonstration alert. The details and log lines below are generated sample data, not detections from real systems.</InfoNote>

            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-line bg-soft/50 p-5">
              <Meta label="Investigation status"><StatusPill label={ALERT_STATUS[selected.status].label} cls={ALERT_STATUS[selected.status].cls} dot /></Meta>
              <Meta label="Alert source">{selected.source}</Meta>
              <Meta label="Affected asset">{assetName(db, selected.assetId)}</Meta>
              <Meta label="Detection time">{fmtDateTime(selected.detectedAt)}</Meta>
              <Meta label="Acknowledged">{selected.acknowledgedAt ? fmtDateTime(selected.acknowledgedAt) : 'Not yet'}</Meta>
              <Meta label="Severity">{SEVERITY[selected.severity].label}</Meta>
            </dl>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">What we observed</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.description}</p>
            </section>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Example log sample</h3>
              <div className="mono mt-2 overflow-x-auto rounded-xl bg-[#0B2133] p-4 text-[12px] leading-6 text-[#B9D6E6]">
                {selected.evidence.map((line, i) => (
                  <p key={i} className="whitespace-pre-wrap break-words">
                    <span className="mr-2 select-none text-[#4B6B83]">{String(i + 1).padStart(2, '0')}</span>{line}
                  </p>
                ))}
              </div>
              <p className="mt-1.5 text-[11.5px] leading-5 text-muted">Example log lines for this demonstration. They were not captured from your systems.</p>
            </section>

            <section className="rounded-2xl border border-[#BFE3E7] bg-[#F0F9FA] p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-teal">Recommended next step</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.nextStep}</p>
            </section>
          </div>
        )}
      </Drawer>
    </div>
  )
}
