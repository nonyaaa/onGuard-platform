import { useMemo, useState, type FormEvent } from 'react'
import {
  CircleCheck, Clock, FileText, LifeBuoy, MessageSquare, Search, Send, UserRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  EmptyState, InfoNote, PageHeader, Segmented, SeverityBadge, StatusPill,
} from '../../components/ui'
import {
  ANALYSTS, assetName, INCIDENT_FLOW, INCIDENT_STATUS, orgName,
} from '../../utils/security'
import { cx, fmtDateTime, timeAgo } from '../../utils/format'
import type { Incident, IncidentStatus, TimelineKind } from '../../types'

const SOURCE_LABEL: Record<Incident['source'], { label: string; cls: string }> = {
  customer: { label: 'Customer-reported', cls: 'bg-[#E4EDF4] text-navy' },
  monitoring: { label: 'Detected by monitoring', cls: 'bg-teal-100 text-teal' },
}

const KIND_META: Record<TimelineKind, { label: string; cls: string; icon: LucideIcon; tag?: string }> = {
  system: { label: 'System', cls: 'bg-soft text-navy', icon: FileText },
  status: { label: 'Status change', cls: 'bg-[#E4EDF4] text-navy', icon: Clock },
  note: { label: 'Internal investigation note', cls: 'bg-med-soft text-med', icon: FileText, tag: 'Internal · hidden from customer' },
  update: { label: 'Customer-facing update', cls: 'bg-teal-100 text-teal', icon: MessageSquare, tag: 'Visible to customer' },
  resolution: { label: 'Resolution details', cls: 'bg-[#E3F3EC] text-[#17694A]', icon: CircleCheck, tag: 'Visible to customer' },
  customer: { label: 'Customer reply', cls: 'bg-soft text-navy', icon: UserRound },
}

const STEP_LABEL: Record<IncidentStatus, string> = {
  submitted: 'Submitted', investigating: 'Investigating', awaiting: 'Awaiting customer', resolved: 'Resolved', closed: 'Closed',
}

export default function AdminIncidents() {
  const { db } = useApp()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all')
  const [orgFilter, setOrgFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...db.incidents]
      .filter((i) => {
        if (statusFilter !== 'all' && i.status !== statusFilter) return false
        if (orgFilter !== 'all' && i.orgId !== orgFilter) return false
        if (q && !`${i.title} ${i.ref} ${i.category} ${orgName(db, i.orgId)}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }, [db, query, statusFilter, orgFilter])

  const selected = filtered.find((i) => i.id === selectedId) ?? filtered[0] ?? null
  const openCount = db.incidents.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length
  const unassigned = db.incidents.filter((i) => !i.assignee && i.status !== 'closed').length

  return (
    <div className="space-y-5">
      <PageHeader title="Incident Response"
        subtitle="Workspace for customer incidents and monitoring-opened incidents across all organizations. Assign an analyst, update the status, keep internal notes private and send customer-facing updates."
        actions={<span className="chip bg-soft text-muted">{openCount} open · {unassigned} unassigned</span>} />

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Incident list */}
        <section className="card flex flex-col overflow-hidden xl:col-span-4">
          <div className="space-y-3 border-b border-line p-4">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
              <input type="search" className="field !pl-9" placeholder="Search incident, reference or customer" aria-label="Search incidents"
                value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="flex gap-2.5">
              <select className="field !py-2 !text-[13px]" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | IncidentStatus)}>
                <option value="all">All statuses</option>
                {(Object.keys(INCIDENT_STATUS) as IncidentStatus[]).map((s) => <option key={s} value={s}>{INCIDENT_STATUS[s].label}</option>)}
              </select>
              <select className="field !py-2 !text-[13px]" aria-label="Filter by organization" value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
                <option value="all">All organizations</option>
                {db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
          </div>
          {filtered.length === 0 ? (
            <div className="p-5"><EmptyState compact icon={Search} title="No incidents match" text="Adjust the search, status or organization filter." /></div>
          ) : (
            <ul className="max-h-[560px] flex-1 divide-y divide-line overflow-y-auto xl:max-h-[calc(100vh-19rem)]">
              {filtered.map((i) => (
                <li key={i.id}>
                  <button type="button" onClick={() => setSelectedId(i.id)} aria-current={selected?.id === i.id ? 'true' : undefined}
                    className={cx('w-full cursor-pointer border-l-[3px] px-4 py-3.5 text-left transition', selected?.id === i.id ? 'border-teal bg-teal-100/40' : 'border-transparent hover:bg-soft/60')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="mono text-[10.5px] font-semibold text-muted">{i.ref}</span>
                      <StatusPill label={INCIDENT_STATUS[i.status].label} cls={INCIDENT_STATUS[i.status].cls} dot />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-navy">{i.title}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                      <span className="truncate">{orgName(db, i.orgId)} · {timeAgo(i.updatedAt)}{i.assignee ? ` · ${i.assignee.split(' ')[0]}` : ' · unassigned'}</span>
                      <SeverityBadge severity={i.severity} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line bg-soft/50 px-4 py-2.5 text-[11.5px] font-medium text-muted">
            {filtered.length} incident{filtered.length === 1 ? '' : 's'} shown · sorted by last update
          </div>
        </section>

        {/* Workspace */}
        <div className="min-w-0 xl:col-span-8">
          {selected ? (
            <IncidentWorkspace key={selected.id} incident={selected} />
          ) : (
            <div className="card p-6 sm:p-10">
              <EmptyState icon={LifeBuoy} title="Select an incident" text="Choose an incident from the list to see its details, timeline and response controls." />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function IncidentWorkspace({ incident }: { incident: Incident }) {
  const { db, updateIncident, addIncidentEntry, toast } = useApp()
  const [kind, setKind] = useState<'note' | 'update' | 'resolution'>('note')
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const timeline = [...incident.timeline].sort((a, b) => a.at.localeCompare(b.at))
  const step = INCIDENT_STATUS[incident.status].step
  const summary = [
    orgName(db, incident.orgId),
    incident.assetId ? assetName(db, incident.assetId) : 'No asset linked',
    `Opened ${fmtDateTime(incident.createdAt)}`,
  ].join(' · ')

  function changeStatus(next: IncidentStatus) {
    if (next === incident.status) return
    updateIncident(incident.id, { status: next })
    toast(`${incident.ref} status set to ${INCIDENT_STATUS[next].label} (demo).`, 'success')
  }

  function assign(next: string) {
    updateIncident(incident.id, { assignee: next || null })
    toast(next ? `${incident.ref} assigned to ${next}.` : `Assignment removed from ${incident.ref}.`, 'info')
  }

  function addEntry(e: FormEvent) {
    e.preventDefault()
    if (text.trim().length < 3) {
      setError('Write at least a few words before adding to the timeline.')
      return
    }
    addIncidentEntry(incident.id, kind, text.trim())
    setText('')
    setError('')
    toast(kind === 'note' ? 'Internal note added. The customer cannot see it.' : kind === 'update' ? 'Customer-facing update added to the timeline.' : 'Resolution details recorded.', 'success')
  }

  const placeholders: Record<typeof kind, string> = {
    note: 'Private note for OnGuard analysts. The customer does not see this.',
    update: 'Message to the customer. This appears in their incident timeline.',
    resolution: 'What fixed the issue and how it was confirmed.',
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill label={INCIDENT_STATUS[incident.status].label} cls={INCIDENT_STATUS[incident.status].cls} dot />
            <StatusPill label={SOURCE_LABEL[incident.source].label} cls={SOURCE_LABEL[incident.source].cls} />
            <SeverityBadge severity={incident.severity} />
          </div>
          <span className="mono text-[12px] font-semibold text-muted">{incident.ref}</span>
        </div>
        <h2 className="mt-3 text-[21px] font-extrabold leading-snug sm:text-[24px]">{incident.title}</h2>
        <p className="mt-1.5 text-[12.5px] text-muted">{summary}</p>

        <ol className="mt-5 grid grid-cols-5 gap-1.5">
          {INCIDENT_FLOW.map((s) => {
            const idx = INCIDENT_STATUS[s].step
            const done = idx <= step
            return (
              <li key={s}>
                <div className={cx('h-1.5 rounded-full transition-colors', done ? 'bg-teal' : 'bg-[#E2EAF0]')} />
                <p className={cx('mt-1.5 text-[10.5px] font-semibold leading-tight', idx === step ? 'text-navy' : done ? 'text-teal' : 'text-muted')}>{STEP_LABEL[s]}</p>
              </li>
            )
          })}
        </ol>

        <div className="mt-5 rounded-xl bg-soft/70 px-4 py-3 text-[13px] leading-6 text-ink">
          <span className="mr-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">Reported</span>
          {incident.description}
        </div>
        <p className="mt-3 text-[12px] text-muted">
          Contact: {incident.contactName} · {incident.contactEmail}{incident.contactPhone ? ` · ${incident.contactPhone}` : ''} · {incident.category}
        </p>
      </section>

      {/* Controls */}
      <section className="card p-5 sm:p-6">
        <h3 className="text-[15px] font-bold text-navy">Response controls</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ai-assignee" className="label">Assigned analyst</label>
            <select id="ai-assignee" className="field" value={incident.assignee ?? ''} onChange={(e) => assign(e.target.value)}>
              <option value="">Unassigned</option>
              {ANALYSTS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ai-status" className="label">Incident status</label>
            <select id="ai-status" className="field" value={incident.status} onChange={(e) => { const next = e.target.value as IncidentStatus; changeStatus(next); if (next === 'resolved') setKind('resolution') }}>
              {(Object.keys(INCIDENT_STATUS) as IncidentStatus[]).map((s) => <option key={s} value={s}>{INCIDENT_STATUS[s].label}</option>)}
            </select>
          </div>
        </div>
        <InfoNote className="mt-4">Status changes and assignments are added to the timeline automatically. Internal notes stay hidden from the customer; customer updates and resolution details appear in their portal.</InfoNote>
      </section>

      {/* Resolution */}
      {incident.resolution && (
        <section className="rounded-2xl border border-[#CDE7DB] bg-[#F3FAF6] p-5">
          <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#17694A]"><CircleCheck size={14} aria-hidden />Recorded resolution</h3>
          <p className="mt-2 text-sm leading-6 text-ink">{incident.resolution}</p>
        </section>
      )}

      {/* Timeline */}
      <section className="card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold text-navy">Timeline and investigation notes</h3>
          <span className="chip bg-soft text-muted">{timeline.length} entr{timeline.length === 1 ? 'y' : 'ies'}</span>
        </div>
        <ol className="mt-4">
          {timeline.map((t, i) => {
            const meta = KIND_META[t.kind]
            const Icon = meta.icon
            return (
              <li key={t.id} className="relative flex gap-3.5 pb-5 last:pb-0">
                {i < timeline.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-line" />}
                <span className={cx('relative grid size-8 shrink-0 place-items-center rounded-full', meta.cls)}><Icon size={15} aria-hidden /></span>
                <div className={cx('min-w-0 flex-1 rounded-xl px-3.5 py-2.5', t.kind === 'note' ? 'border border-[#F2DDB8] bg-[#FFFBF2]' : 'bg-soft/50')}>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                    <span className={cx('font-bold', t.kind === 'note' ? 'text-med' : 'text-navy')}>{meta.label}</span>
                    {meta.tag && <span className="chip bg-white text-muted !px-1.5 !py-0.5 !text-[9.5px] ring-1 ring-line">{meta.tag}</span>}
                    <span className="text-muted">· {t.actor} · {fmtDateTime(t.at)}</span>
                  </p>
                  <p className="mt-1.5 text-[13px] leading-6 text-ink">{t.text}</p>
                </div>
              </li>
            )
          })}
        </ol>

        {/* Composer */}
        <form onSubmit={addEntry} className="mt-5 rounded-2xl border border-line bg-soft/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] font-bold text-navy">Add to timeline</p>
            <Segmented ariaLabel="Entry type" value={kind} onChange={(v) => { setKind(v); setError('') }}
              options={[{ value: 'note', label: 'Internal note' }, { value: 'update', label: 'Customer update' }, { value: 'resolution', label: 'Resolution details' }]} />
          </div>
          <label htmlFor="ai-entry" className="sr-only">{KIND_META[kind].label}</label>
          <textarea id="ai-entry" rows={3} className="field mt-3" placeholder={placeholders[kind]} value={text} aria-invalid={!!error}
            onChange={(e) => { setText(e.target.value); setError('') }} />
          {error && <p className="mt-1.5 text-xs font-medium text-crit">{error}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11.5px] leading-4 text-muted">
              {kind === 'note' ? 'Visible to OnGuard analysts only.' : kind === 'update' ? 'Shown to the customer in their portal.' : 'Stored as the incident resolution and shown to the customer.'}
            </p>
            <button type="submit" className="btn-dark btn-sm"><Send size={14} aria-hidden />Add to timeline</button>
          </div>
        </form>
      </section>
    </div>
  )
}
