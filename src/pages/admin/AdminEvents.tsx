import { useMemo, useState } from 'react'
import { Activity, Bell, Building2, ChevronRight, Search, ShieldAlert } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, InfoNote, KpiCard, Meta, PageHeader, SeverityBadge, StatusPill,
} from '../../components/ui'
import {
  assetName, buildEvents, orgName, SEVERITY, SEVERITY_ORDER, withinPeriod,
} from '../../utils/security'
import { fmtDateTime, timeAgo } from '../../utils/format'
import type { SecurityEvent, Severity } from '../../types'

const TYPE_CLS: Record<SecurityEvent['type'], string> = {
  Alert: 'bg-teal-100 text-teal', Finding: 'bg-med-soft text-med', Incident: 'bg-[#E4EDF4] text-navy', Monitoring: 'bg-low-soft text-low',
}

function statusTone(s: string): string {
  if (s === 'Open' || s === 'Failed' || s === 'New') return 'bg-crit-soft text-crit'
  if (s === 'Acknowledged' || s === 'Resolved' || s === 'Closed') return 'bg-[#E3F3EC] text-[#17694A]'
  if (s === 'In progress' || s === 'Under investigation' || s === 'Awaiting customer' || s === 'Warning') return 'bg-med-soft text-med'
  return 'bg-info-soft text-info'
}

type Period = '24h' | '7d' | '30d' | 'all'

export default function AdminEvents() {
  const { db } = useApp()
  const [query, setQuery] = useState('')
  const [orgFilter, setOrgFilter] = useState('all')
  const [severity, setSeverity] = useState<'all' | Severity>('all')
  const [type, setType] = useState<'all' | SecurityEvent['type']>('all')
  const [period, setPeriod] = useState<Period>('7d')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const events = useMemo(() => buildEvents(db), [db])
  const selected = events.find((e) => e.id === selectedId) ?? null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return events.filter((e) => {
      if (orgFilter !== 'all' && e.orgId !== orgFilter) return false
      if (severity !== 'all' && e.severity !== severity) return false
      if (type !== 'all' && e.type !== type) return false
      if (!withinPeriod(e.at, period)) return false
      if (q && !`${e.title} ${e.detail} ${e.type} ${orgName(db, e.orgId)} ${assetName(db, e.assetId)}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [events, query, orgFilter, severity, type, period, db])

  const newAlerts = events.filter((e) => e.type === 'Alert' && e.status === 'New')
  const critical = events.filter((e) => e.severity === 'critical' && !['Closed', 'Resolved'].includes(e.status))
  const orgsAffected = new Set(events.filter((e) => withinPeriod(e.at, '7d')).map((e) => e.orgId)).size

  return (
    <div className="space-y-5">
      <PageHeader title="Global Security Events"
        subtitle="One unified event stream across every customer organization: simulated alerts, findings, incidents and monitoring warnings. Use it to spot patterns and follow up where it matters." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Events in stream" value={events.length} icon={Activity} tone="navy" hint="All simulated events across customers" />
        <KpiCard label="Unacknowledged alerts" value={newAlerts.length} icon={Bell} tone="red" hint="Customers have not acknowledged yet" />
        <KpiCard label="Unresolved critical events" value={critical.length} icon={ShieldAlert} tone="amber" hint="Critical and still open or in progress" />
        <KpiCard label="Organizations active (7d)" value={orgsAffected} icon={Building2} tone="teal" hint="Had at least one event this week" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search title, detail, organization or asset" aria-label="Search events"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by organization" value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
          <option value="all">All organizations</option>
          {db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by severity" value={severity} onChange={(e) => setSeverity(e.target.value as 'all' | Severity)}>
          <option value="all">All severities</option>
          {SEVERITY_ORDER.map((s) => <option key={s} value={s}>{SEVERITY[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by event type" value={type} onChange={(e) => setType(e.target.value as 'all' | SecurityEvent['type'])}>
          <option value="all">All types</option>
          <option value="Alert">Alert</option>
          <option value="Finding">Finding</option>
          <option value="Incident">Incident</option>
          <option value="Monitoring">Monitoring</option>
        </select>
        <select className="field !w-auto" aria-label="Filter by time period" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="all">All time</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={Search} title="No events match your filters" text="Widen the time period, or clear the organization, severity and type filters." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Event</th>
                  <th scope="col" className="th">Severity</th>
                  <th scope="col" className="th">Organization</th>
                  <th scope="col" className="th">Asset</th>
                  <th scope="col" className="th">Detected</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.slice(0, 60).map((e) => (
                  <tr key={e.id} onClick={() => setSelectedId(e.id)} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(ev) => { ev.stopPropagation(); setSelectedId(e.id) }} className="flex cursor-pointer items-center gap-2.5 text-left">
                        <span className={`chip ${TYPE_CLS[e.type]} shrink-0`}>{e.type}</span>
                        <span className="text-[13.5px] font-bold text-navy group-hover:text-teal">{e.title}</span>
                      </button>
                    </td>
                    <td className="td"><SeverityBadge severity={e.severity} /></td>
                    <td className="td text-[13px]">{orgName(db, e.orgId)}</td>
                    <td className="td text-[13px]">{assetName(db, e.assetId)}</td>
                    <td className="td whitespace-nowrap">
                      <span className="block text-[13px] text-ink">{fmtDateTime(e.at)}</span>
                      <span className="block text-[11.5px] text-muted">{timeAgo(e.at)}</span>
                    </td>
                    <td className="td"><StatusPill label={e.status} cls={statusTone(e.status)} dot /></td>
                    <td className="td text-right"><ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {filtered.length > 0 && (
        <p className="text-[12px] font-medium text-muted">
          Showing {Math.min(60, filtered.length)} of {filtered.length} events for the selected filters{filtered.length > 60 ? ' (newest first)' : ''}. All events are simulated demonstration data.
        </p>
      )}

      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.title ?? ''} width="max-w-lg"
        eyebrow={selected && (
          <>
            <SeverityBadge severity={selected.severity} />
            <StatusPill label={selected.status} cls={statusTone(selected.status)} dot />
            <StatusPill label={selected.type} cls={TYPE_CLS[selected.type]} />
          </>
        )}
        subtitle={selected && <>{orgName(db, selected.orgId)} · {fmtDateTime(selected.at)}</>}
        footer={<button type="button" className="btn-outline" onClick={() => setSelectedId(null)}>Close</button>}>
        {selected && (
          <div className="space-y-6">
            <InfoNote>Simulated event. The same event is visible to the customer organization in its own portal, scoped to that organization only.</InfoNote>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-line bg-soft/50 p-5">
              <Meta label="Organization">{orgName(db, selected.orgId)}</Meta>
              <Meta label="Affected asset">{assetName(db, selected.assetId)}</Meta>
              <Meta label="Event type">{selected.type}</Meta>
              <Meta label="Severity">{SEVERITY[selected.severity].label}</Meta>
              <Meta label="Detected">{fmtDateTime(selected.at)}</Meta>
              <Meta label="Current status">{selected.status}</Meta>
            </dl>
            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Details</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.detail}</p>
            </section>
            <section className="rounded-xl border border-line px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Event reference</p>
              <p className="mono mt-1 text-[12.5px] text-navy">SIM-{selected.id.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 12)}</p>
            </section>
          </div>
        )}
      </Drawer>
    </div>
  )
}
