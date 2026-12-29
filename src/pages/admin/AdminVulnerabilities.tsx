import { useMemo, useState } from 'react'
import { Bug, Check, ChevronRight, CircleCheck, Clock, Search, ShieldAlert, Star } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, InfoNote, KpiCard, Meta, PageHeader, SeverityBadge, StatusPill, Toggle,
} from '../../components/ui'
import {
  ANALYSTS, assetName, orgName, SEVERITY, SEVERITY_ORDER, VULN_STATUS,
} from '../../utils/security'
import { fmtDate, fmtDateTime, timeAgo } from '../../utils/format'
import type { Severity, VulnStatus, Vulnerability } from '../../types'

type SortKey = 'priority' | 'severity' | 'newest'

export default function AdminVulnerabilities() {
  const { db } = useApp()
  const [query, setQuery] = useState('')
  const [orgFilter, setOrgFilter] = useState('all')
  const [severity, setSeverity] = useState<'all' | Severity>('all')
  const [status, setStatus] = useState<'all' | VulnStatus>('all')
  const [analyst, setAnalyst] = useState('all')
  const [sort, setSort] = useState<SortKey>('priority')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = db.vulns.find((v) => v.id === selectedId) ?? null
  const open = db.vulns.filter((v) => v.status === 'open' || v.status === 'in-progress')
  const criticalOpen = open.filter((v) => v.severity === 'critical').length
  const highOpen = open.filter((v) => v.severity === 'high').length
  const inProgress = db.vulns.filter((v) => v.status === 'in-progress').length
  const resolved = db.vulns.filter((v) => v.status === 'resolved').length

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = db.vulns.filter((v) => {
      if (orgFilter !== 'all' && v.orgId !== orgFilter) return false
      if (severity !== 'all' && v.severity !== severity) return false
      if (status !== 'all' && v.status !== status) return false
      if (analyst === 'unassigned' && v.assignedTo) return false
      if (analyst !== 'all' && analyst !== 'unassigned' && v.assignedTo !== analyst) return false
      if (q && !`${v.title} ${v.category} ${orgName(db, v.orgId)} ${assetName(db, v.assetId)}`.toLowerCase().includes(q)) return false
      return true
    })
    return rows.sort((a, b) => {
      if (sort === 'newest') return b.detectedAt.localeCompare(a.detectedAt)
      if (sort === 'priority') {
        const p = Number(b.prioritized) - Number(a.prioritized)
        if (p !== 0) return p
      }
      const diff = SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
      return diff !== 0 ? diff : b.detectedAt.localeCompare(a.detectedAt)
    })
  }, [db, query, orgFilter, severity, status, analyst, sort])

  return (
    <div className="space-y-5">
      <PageHeader title="Vulnerability Oversight"
        subtitle="All simulated findings across customer organizations. Prioritise, assign an analyst and track remediation through to resolution. Findings are sample data, not verified vulnerabilities." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Critical open" value={criticalOpen} icon={ShieldAlert} tone="red" hint="Needs immediate analyst attention" />
        <KpiCard label="High open" value={highOpen} icon={Bug} tone="amber" hint="Critical and high are reviewed first" />
        <KpiCard label="In remediation" value={inProgress} icon={Clock} tone="navy" hint="Customer or analyst working on the fix" />
        <KpiCard label="Resolved" value={resolved} icon={CircleCheck} tone="green" hint="Fixed and verified to date" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search finding, category, organization or asset" aria-label="Search findings"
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
        <select className="field !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as 'all' | VulnStatus)}>
          <option value="all">All statuses</option>
          {(Object.keys(VULN_STATUS) as VulnStatus[]).map((s) => <option key={s} value={s}>{VULN_STATUS[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by assigned analyst" value={analyst} onChange={(e) => setAnalyst(e.target.value)}>
          <option value="all">All analysts</option>
          {ANALYSTS.map((a) => <option key={a} value={a}>{a}</option>)}
          <option value="unassigned">Unassigned</option>
        </select>
        <select className="field !w-auto" aria-label="Sort findings" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="priority">Sort: prioritised first</option>
          <option value="severity">Sort: severity</option>
          <option value="newest">Sort: newest first</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={Search} title="No findings match your filters" text="Try a different search, or clear the organization, severity, status and analyst filters." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Finding</th>
                  <th scope="col" className="th">Organization</th>
                  <th scope="col" className="th">Asset</th>
                  <th scope="col" className="th">Severity</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th">Analyst</th>
                  <th scope="col" className="th">Detected</th>
                  <th scope="col" className="th"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((v) => (
                  <tr key={v.id} onClick={() => setSelectedId(v.id)} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(v.id) }} className="flex cursor-pointer items-center gap-2 text-left">
                        {v.prioritized && <Star size={14} className="shrink-0 fill-med text-med" aria-label="Prioritised" />}
                        <span>
                          <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{v.title}</span>
                          <span className="mt-0.5 block text-[11.5px] text-muted">{v.category}</span>
                        </span>
                      </button>
                    </td>
                    <td className="td text-[13px]">{orgName(db, v.orgId)}</td>
                    <td className="td text-[13px]">{assetName(db, v.assetId)}</td>
                    <td className="td"><SeverityBadge severity={v.severity} /></td>
                    <td className="td"><StatusPill label={VULN_STATUS[v.status].label} cls={VULN_STATUS[v.status].cls} dot /></td>
                    <td className="td text-[13px]">{v.assignedTo ?? <span className="text-muted">Unassigned</span>}</td>
                    <td className="td whitespace-nowrap text-[12.5px] text-muted">{timeAgo(v.detectedAt)}</td>
                    <td className="td text-right"><ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-[12px] font-medium text-muted">Showing {filtered.length} of {db.vulns.length} simulated findings across {db.orgs.length} organizations.</p>

      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.title ?? ''} width="max-w-xl"
        eyebrow={selected && (
          <>
            <SeverityBadge severity={selected.severity} />
            <StatusPill label={VULN_STATUS[selected.status].label} cls={VULN_STATUS[selected.status].cls} dot />
            {selected.prioritized && <StatusPill label="Prioritised" cls="bg-med-soft text-med" />}
          </>
        )}
        subtitle={selected && <>{orgName(db, selected.orgId)} · {assetName(db, selected.assetId)} · Detected {fmtDate(selected.detectedAt)}</>}>
        {selected && <VulnWorkspace key={selected.id} vuln={selected} onClose={() => setSelectedId(null)} />}
      </Drawer>
    </div>
  )
}

function VulnWorkspace({ vuln, onClose }: { vuln: Vulnerability; onClose: () => void }) {
  const { db, adminUpdateVuln, toast } = useApp()
  const [assignee, setAssignee] = useState(vuln.assignedTo ?? '')
  const [status, setStatus] = useState<VulnStatus>(vuln.status)
  const [prioritized, setPrioritized] = useState(vuln.prioritized)
  const [note, setNote] = useState(vuln.note ?? '')

  const dirty = assignee !== (vuln.assignedTo ?? '') || status !== vuln.status || prioritized !== vuln.prioritized || note.trim() !== (vuln.note ?? '')
  const org = db.orgs.find((o) => o.id === vuln.orgId)

  function save() {
    const statusChanged = status !== vuln.status
    adminUpdateVuln(vuln.id, {
      status, assignedTo: assignee || null, prioritized, note: note.trim() || null,
      ...(status === 'resolved' && !vuln.resolution ? { resolution: note.trim() || undefined } : {}),
    })
    toast(statusChanged
      ? `Finding marked as ${VULN_STATUS[status].label.toLowerCase()} for ${org?.name ?? 'customer'}.`
      : 'Finding updated.', 'success')
  }

  return (
    <div className="space-y-6">
      <InfoNote>Simulated demonstration finding. Changes made here appear in the customer portal for <strong className="font-semibold text-ink">{org?.name}</strong> and are saved in this browser only.</InfoNote>

      <section>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">What was found</h3>
        <p className="mt-2 text-sm leading-6 text-ink">{vuln.description}</p>
      </section>

      <section className="rounded-2xl border border-[#F2DDB8] bg-[#FFFBF2] p-4">
        <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-med"><ShieldAlert size={14} aria-hidden />Business impact</h3>
        <p className="mt-2 text-sm leading-6 text-ink">{vuln.impact}</p>
      </section>

      <section className="rounded-2xl border border-line bg-soft/60 p-4">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-teal">Recommended action</h3>
        <p className="mt-2 text-sm leading-6 text-ink">{vuln.recommendation}</p>
      </section>

      {vuln.resolution && (
        <section className="rounded-2xl border border-[#CDE7DB] bg-[#F3FAF6] p-4">
          <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#17694A]"><CircleCheck size={14} aria-hidden />Recorded resolution</h3>
          <p className="mt-2 text-sm leading-6 text-ink">{vuln.resolution}</p>
        </section>
      )}

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
        <Meta label="Detected">{fmtDateTime(vuln.detectedAt)}</Meta>
        <Meta label="Last status change">{vuln.statusChangedAt ? fmtDateTime(vuln.statusChangedAt) : 'No change yet'}</Meta>
        <Meta label="Affected asset">{assetName(db, vuln.assetId)}</Meta>
        <Meta label="Category">{vuln.category}</Meta>
      </dl>

      {/* Analyst controls */}
      <section className="rounded-2xl border border-line p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#E4EDF4] text-navy"><Check size={17} aria-hidden /></span>
          <div>
            <h3 className="text-[14px] font-bold text-navy">Analyst workspace</h3>
            <p className="mt-0.5 text-xs leading-5 text-muted">Assign the finding, set its status and record remediation notes.</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vw-analyst" className="label">Assigned analyst</label>
            <select id="vw-analyst" className="field" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {ANALYSTS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="vw-status" className="label">Investigation / remediation status</label>
            <select id="vw-status" className="field" value={status} onChange={(e) => setStatus(e.target.value as VulnStatus)}>
              {(Object.keys(VULN_STATUS) as VulnStatus[]).map((s) => <option key={s} value={s}>{VULN_STATUS[s].label}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4 rounded-xl bg-soft px-4 py-3">
          <div>
            <p className="text-[13px] font-bold text-navy">Prioritise this finding</p>
            <p className="mt-0.5 text-[11.5px] leading-4 text-muted">Prioritised findings appear first in the analyst queue and are flagged for the customer.</p>
          </div>
          <Toggle label="Prioritise finding" checked={prioritized} onChange={setPrioritized} />
        </div>
        <div className="mt-4">
          <label htmlFor="vw-note" className="label">Remediation note</label>
          <textarea id="vw-note" rows={3} className="field" placeholder="e.g. Maintenance window agreed with customer IT for Thursday night."
            value={note} onChange={(e) => setNote(e.target.value)} />
          <p className="mt-1.5 text-[11.5px] leading-4 text-muted">Shown to the customer as the latest analyst note. If you mark the finding resolved, this note is used as the resolution when none exists.</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-5">
        <button type="button" className="btn-outline" onClick={onClose}>Close</button>
        <button type="button" className="btn-primary" onClick={save} disabled={!dirty}><Check size={16} aria-hidden />Save changes</button>
      </div>
    </div>
  )
}
