import { useMemo, useState } from 'react'
import {
  Bug, ChevronRight, CircleCheck, Clock, RefreshCw, Search, ShieldAlert, ShieldCheck,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, InfoNote, KpiCard, Meta, PageHeader, SeverityBadge, StatusPill,
} from '../../components/ui'
import { assetName, SEVERITY, SEVERITY_ORDER, VULN_STATUS } from '../../utils/security'
import { fmtDate, fmtDateTime, timeAgo } from '../../utils/format'
import type { Severity, VulnStatus } from '../../types'

type SortKey = 'severity' | 'newest' | 'oldest'

export default function Vulnerabilities() {
  const { db, org, canEdit, setVulnStatus, toast } = useApp()
  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState<'all' | Severity>('all')
  const [status, setStatus] = useState<'all' | VulnStatus>('all')
  const [sort, setSort] = useState<SortKey>('severity')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  if (!org) return null

  const vulns = db.vulns.filter((v) => v.orgId === org.id)
  const selected = vulns.find((v) => v.id === selectedId) ?? null

  const openList = vulns.filter((v) => v.status === 'open' || v.status === 'in-progress')
  const criticalOpen = openList.filter((v) => v.severity === 'critical').length
  const inProgress = vulns.filter((v) => v.status === 'in-progress').length
  const resolved = vulns.filter((v) => v.status === 'resolved').length
  const accepted = vulns.filter((v) => v.status === 'accepted-risk').length

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = vulns.filter((v) => {
      if (severity !== 'all' && v.severity !== severity) return false
      if (status !== 'all' && v.status !== status) return false
      if (q && !`${v.title} ${v.category} ${v.description} ${assetName(db, v.assetId)}`.toLowerCase().includes(q)) return false
      return true
    })
    return rows.sort((a, b) => {
      if (sort === 'newest') return b.detectedAt.localeCompare(a.detectedAt)
      if (sort === 'oldest') return a.detectedAt.localeCompare(b.detectedAt)
      const diff = SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
      return diff !== 0 ? diff : b.detectedAt.localeCompare(a.detectedAt)
    })
  }, [vulns, query, severity, status, sort, db])

  function changeStatus(next: VulnStatus) {
    if (!selected) return
    setVulnStatus(selected.id, next)
    if (next === 'resolved') toast('Finding marked as resolved. Your security score is updated in this demo.', 'success')
    else if (next === 'in-progress') toast('Finding marked as in progress. Remediation tracking updated.', 'info')
    else if (next === 'accepted-risk') toast('Finding marked as accepted risk.', 'info')
    else toast('Finding reopened.', 'info')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Vulnerabilities"
        subtitle="Simulated security weaknesses found in your registered assets, with the business impact and a recommended fix for each. These are demonstration findings, not verified vulnerabilities." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Open findings" value={openList.length} icon={Bug} tone="amber" hint={criticalOpen ? `${criticalOpen} rated critical` : 'None rated critical'} />
        <KpiCard label="In progress" value={inProgress} icon={Clock} tone="navy" hint="Remediation started" />
        <KpiCard label="Resolved" value={resolved} icon={CircleCheck} tone="green" hint="Fixed and closed" />
        <KpiCard label="Accepted risk" value={accepted} icon={ShieldCheck} tone="slate" hint="Knowingly left open" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search findings, categories or assets" aria-label="Search findings"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by severity" value={severity} onChange={(e) => setSeverity(e.target.value as 'all' | Severity)}>
          <option value="all">All severities</option>
          {SEVERITY_ORDER.map((s) => <option key={s} value={s}>{SEVERITY[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as 'all' | VulnStatus)}>
          <option value="all">All statuses</option>
          {(Object.keys(VULN_STATUS) as VulnStatus[]).map((s) => <option key={s} value={s}>{VULN_STATUS[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Sort findings" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="severity">Sort: severity</option>
          <option value="newest">Sort: newest first</option>
          <option value="oldest">Sort: oldest first</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Search} title={vulns.length === 0 ? 'No findings recorded' : 'No findings match your filters'}
              text={vulns.length === 0 ? 'Simulated findings will appear here after monitoring starts on your assets.' : 'Try a different search term, or clear the severity and status filters.'} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Finding</th>
                  <th scope="col" className="th">Severity</th>
                  <th scope="col" className="th">Affected asset</th>
                  <th scope="col" className="th">Detected</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th"><span className="sr-only">Open details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((v) => (
                  <tr key={v.id} onClick={() => setSelectedId(v.id)} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(v.id) }} className="cursor-pointer text-left">
                        <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{v.title}</span>
                        <span className="mt-0.5 block text-[11.5px] text-muted">{v.category}</span>
                      </button>
                    </td>
                    <td className="td"><SeverityBadge severity={v.severity} /></td>
                    <td className="td text-[13px]">{assetName(db, v.assetId)}</td>
                    <td className="td whitespace-nowrap">
                      <span className="block text-[13px] font-medium text-ink">{fmtDate(v.detectedAt)}</span>
                      <span className="block text-[11.5px] text-muted">{timeAgo(v.detectedAt)}</span>
                    </td>
                    <td className="td"><StatusPill label={VULN_STATUS[v.status].label} cls={VULN_STATUS[v.status].cls} dot /></td>
                    <td className="td text-right"><ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {filtered.length > 0 && <p className="text-[12px] font-medium text-muted">Showing {filtered.length} of {vulns.length} simulated findings.</p>}

      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.title ?? ''} width="max-w-xl"
        eyebrow={selected && <><SeverityBadge severity={selected.severity} /><StatusPill label={VULN_STATUS[selected.status].label} cls={VULN_STATUS[selected.status].cls} dot /></>}
        subtitle={selected && <>{assetName(db, selected.assetId)} · Detected {fmtDate(selected.detectedAt)}</>}
        footer={selected && (canEdit ? (
          <>
            <span className="mr-auto hidden text-[11.5px] text-muted sm:block">Changes are saved in this browser for the demo.</span>
            {(selected.status === 'resolved' || selected.status === 'accepted-risk') && (
              <button type="button" className="btn-outline" onClick={() => changeStatus('open')}><RefreshCw size={15} aria-hidden />Reopen finding</button>
            )}
            {(selected.status === 'open' || selected.status === 'in-progress') && (
              <>
                <button type="button" className="btn-outline" onClick={() => changeStatus('accepted-risk')}>Accept risk</button>
                {selected.status === 'open' && (
                  <button type="button" className="btn-outline" onClick={() => changeStatus('in-progress')}>Start remediation</button>
                )}
                <button type="button" className="btn-primary" onClick={() => changeStatus('resolved')}><CircleCheck size={16} aria-hidden />Mark resolved</button>
              </>
            )}
          </>
        ) : (
          <p className="text-[12.5px] text-muted">Your role is read-only (Security Viewer). Ask an owner or administrator to update findings.</p>
        ))}>
        {selected && (
          <div className="space-y-6">
            <InfoNote>This is a simulated demonstration finding for <strong className="font-semibold text-ink">{org.name}</strong>. It is not a verified vulnerability in a real system.</InfoNote>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">What was found</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.description}</p>
            </section>

            <section className="rounded-2xl border border-[#F2DDB8] bg-[#FFFBF2] p-4">
              <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-med"><ShieldAlert size={14} aria-hidden />Why it matters for your business</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.impact}</p>
            </section>

            <section className="rounded-2xl border border-line bg-soft/60 p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-teal">Recommended action</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.recommendation}</p>
            </section>

            {selected.resolution && (
              <section className="rounded-2xl border border-[#CDE7DB] bg-[#F3FAF6] p-4">
                <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#17694A]"><CircleCheck size={14} aria-hidden />Resolution</h3>
                <p className="mt-2 text-sm leading-6 text-ink">{selected.resolution}</p>
              </section>
            )}

            <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
              <Meta label="Affected asset">{assetName(db, selected.assetId)}</Meta>
              <Meta label="Category">{selected.category}</Meta>
              <Meta label="Detected">{fmtDateTime(selected.detectedAt)}</Meta>
              <Meta label="Last status change">{selected.statusChangedAt ? fmtDateTime(selected.statusChangedAt) : 'No change yet'}</Meta>
              <Meta label="Assigned OnGuard analyst">{selected.assignedTo ?? 'Not assigned'}</Meta>
              <Meta label="Severity">{SEVERITY[selected.severity].label}</Meta>
            </dl>

            {selected.note && (
              <section>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Latest analyst note</h3>
                <p className="mt-2 rounded-xl border border-line bg-soft/50 px-4 py-3 text-[13px] leading-6 text-ink">{selected.note}</p>
              </section>
            )}
          </div>
        )}
      </Drawer>
    </div>
  )
}
