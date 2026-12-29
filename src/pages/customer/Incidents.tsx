import { useMemo, useState, type FormEvent } from 'react'
import {
  Check, ChevronRight, Clock, FileText, LifeBuoy, LoaderCircle, MessageSquare, Plus, Search, Send, ShieldAlert,
  UserRound,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, Field, InfoNote, KpiCard, Meta, Modal, PageHeader, SeverityBadge, StatusPill,
} from '../../components/ui'
import {
  assetName, INCIDENT_CATEGORIES, INCIDENT_FLOW, INCIDENT_STATUS,
} from '../../utils/security'
import { cx, fmtDateTime, timeAgo } from '../../utils/format'
import type { IncidentSource, IncidentStatus, Severity, TimelineKind } from '../../types'

const SOURCE_META: Record<IncidentSource, { label: string; cls: string }> = {
  customer: { label: 'Customer-reported', cls: 'bg-[#E4EDF4] text-navy' },
  monitoring: { label: 'Detected by monitoring', cls: 'bg-teal-100 text-teal' },
}

const STEP_LABEL: Record<IncidentStatus, string> = {
  submitted: 'Submitted', investigating: 'Investigating', awaiting: 'Awaiting you', resolved: 'Resolved', closed: 'Closed',
}

const KIND_META: Record<TimelineKind, { label: string; cls: string; icon: typeof Clock }> = {
  system: { label: 'System', cls: 'bg-soft text-navy', icon: FileText },
  status: { label: 'Status update', cls: 'bg-[#E4EDF4] text-navy', icon: Clock },
  update: { label: 'OnGuard update', cls: 'bg-teal-100 text-teal', icon: MessageSquare },
  resolution: { label: 'Resolution', cls: 'bg-[#E3F3EC] text-[#17694A]', icon: Check },
  customer: { label: 'Your team', cls: 'bg-soft text-navy', icon: UserRound },
  note: { label: 'Internal note', cls: 'bg-med-soft text-med', icon: FileText },
}

const URGENCY_OPTIONS: { value: Severity; label: string }[] = [
  { value: 'low', label: 'Low — little impact, no urgency' },
  { value: 'medium', label: 'Medium — needs attention soon' },
  { value: 'high', label: 'High — serious risk to systems or data' },
  { value: 'critical', label: 'Critical — happening now' },
]

interface IncidentForm {
  title: string; category: string; description: string; assetId: string; severity: Severity;
  contactName: string; contactEmail: string; contactPhone: string
}

export default function Incidents() {
  const { db, org, user, canEdit, createIncident, addIncidentReply, toast } = useApp()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all')
  const [sourceFilter, setSourceFilter] = useState<'all' | IncidentSource>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reply, setReply] = useState('')
  const [replyError, setReplyError] = useState('')
  const [form, setForm] = useState<IncidentForm>({
    title: '', category: INCIDENT_CATEGORIES[0]!, description: '', assetId: '', severity: 'medium',
    contactName: '', contactEmail: '', contactPhone: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const orgId = org?.id ?? ''
  const assets = db.assets.filter((a) => a.orgId === orgId)
  const incidents = db.incidents.filter((i) => i.orgId === orgId)
  const selected = incidents.find((i) => i.id === selectedId) ?? null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return incidents
      .filter((i) => {
        if (statusFilter !== 'all' && i.status !== statusFilter) return false
        if (sourceFilter !== 'all' && i.source !== sourceFilter) return false
        if (q && !`${i.title} ${i.ref} ${i.category} ${i.description}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }, [incidents, query, statusFilter, sourceFilter])

  if (!org || !user) return null

  const openCount = incidents.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length
  const investigating = incidents.filter((i) => i.status === 'investigating').length
  const awaiting = incidents.filter((i) => i.status === 'awaiting').length
  const done = incidents.filter((i) => i.status === 'resolved' || i.status === 'closed').length

  const defaultContact = { name: user.name, email: org.contactEmail, phone: org.contactPhone }

  function openModal() {
    setForm({
      title: '', category: INCIDENT_CATEGORIES[0]!, description: '', assetId: '', severity: 'medium',
      contactName: defaultContact.name, contactEmail: defaultContact.email, contactPhone: defaultContact.phone,
    })
    setErrors({})
    setSaving(false)
    setAddOpen(true)
  }

  function submitIncident(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (form.title.trim().length < 5) found.title = 'Give the incident a short, clear title.'
    if (form.description.trim().length < 20) found.description = 'Describe what happened in at least 20 characters.'
    if (form.contactName.trim().length < 2) found.contactName = 'Enter a contact name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.contactEmail.trim())) found.contactEmail = 'Enter a valid contact email.'
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    window.setTimeout(() => {
      const created = createIncident({
        title: form.title, category: form.category, description: form.description, assetId: form.assetId || null,
        severity: form.severity, contactName: form.contactName, contactEmail: form.contactEmail, contactPhone: form.contactPhone,
      })
      setSaving(false)
      setAddOpen(false)
      setReply('')
      setSelectedId(created.id)
      toast(`Incident ${created.ref} submitted. An OnGuard analyst will review it.`, 'success')
    }, 650)
  }

  function sendReply(e: FormEvent) {
    e.preventDefault()
    if (!selected) return
    if (reply.trim().length < 2) {
      setReplyError('Write a short reply first.')
      return
    }
    addIncidentReply(selected.id, reply.trim())
    setReply('')
    setReplyError('')
    toast('Reply added to the incident timeline (demo).', 'success')
  }

  const visibleTimeline = selected ? selected.timeline.filter((t) => t.kind !== 'note').sort((a, b) => a.at.localeCompare(b.at)) : []

  return (
    <div className="space-y-5">
      <PageHeader title="Incidents"
        subtitle="Report security problems your team notices, and follow how OnGuard investigates them. Customer-reported incidents are kept separate from events detected automatically by monitoring."
        actions={canEdit && <button type="button" className="btn-primary" onClick={openModal}><Plus size={16} aria-hidden />Report an incident</button>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Open incidents" value={openCount} icon={LifeBuoy} tone="navy" hint="Not yet resolved" />
        <KpiCard label="Under investigation" value={investigating} icon={Clock} tone="amber" hint="An analyst is working on it" />
        <KpiCard label="Awaiting your reply" value={awaiting} icon={MessageSquare} tone="red" hint="Needs information from your team" />
        <KpiCard label="Resolved or closed" value={done} icon={Check} tone="green" hint="Completed incidents" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search title, reference or category" aria-label="Search incidents"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | IncidentStatus)}>
          <option value="all">All statuses</option>
          {(Object.keys(INCIDENT_STATUS) as IncidentStatus[]).map((s) => <option key={s} value={s}>{INCIDENT_STATUS[s].label}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by source" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as 'all' | IncidentSource)}>
          <option value="all">All sources</option>
          <option value="customer">Customer-reported</option>
          <option value="monitoring">Detected by monitoring</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={LifeBuoy} title={incidents.length === 0 ? 'No incidents recorded' : 'No incidents match your filters'}
              text={incidents.length === 0 ? 'If something feels wrong, report it here. An OnGuard analyst will review it and reply in the incident timeline.' : 'Try a different search term or clear the filters.'}
              action={incidents.length === 0 && canEdit ? <button type="button" className="btn-primary" onClick={openModal}><Plus size={16} aria-hidden />Report an incident</button> : undefined} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Incident</th>
                  <th scope="col" className="th">Source</th>
                  <th scope="col" className="th">Urgency</th>
                  <th scope="col" className="th">Asset</th>
                  <th scope="col" className="th">Last update</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th"><span className="sr-only">Open details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((i) => (
                  <tr key={i.id} onClick={() => { setSelectedId(i.id); setReply(''); setReplyError('') }} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(i.id); setReply(''); setReplyError('') }} className="cursor-pointer text-left">
                        <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{i.title}</span>
                        <span className="mt-0.5 block text-[11.5px] text-muted"><span className="mono">{i.ref}</span> · {i.category}</span>
                      </button>
                    </td>
                    <td className="td"><StatusPill label={SOURCE_META[i.source].label} cls={SOURCE_META[i.source].cls} /></td>
                    <td className="td"><SeverityBadge severity={i.severity} /></td>
                    <td className="td text-[13px]">{i.assetId ? assetName(db, i.assetId) : 'Not linked'}</td>
                    <td className="td whitespace-nowrap">
                      <span className="block text-[13px] text-ink">{timeAgo(i.updatedAt)}</span>
                      <span className="block text-[11.5px] text-muted">{i.assignee ? `Analyst: ${i.assignee.split(' ')[0]}` : 'Not yet assigned'}</span>
                    </td>
                    <td className="td"><StatusPill label={INCIDENT_STATUS[i.status].label} cls={INCIDENT_STATUS[i.status].cls} dot /></td>
                    <td className="td text-right"><ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail drawer */}
      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.title ?? ''} width="max-w-2xl"
        eyebrow={selected && (
          <>
            <StatusPill label={INCIDENT_STATUS[selected.status].label} cls={INCIDENT_STATUS[selected.status].cls} dot />
            <StatusPill label={SOURCE_META[selected.source].label} cls={SOURCE_META[selected.source].cls} />
            <SeverityBadge severity={selected.severity} />
          </>
        )}
        subtitle={selected && <><span className="mono">{selected.ref}</span> · Opened {fmtDateTime(selected.createdAt)}</>}
        footer={<button type="button" className="btn-outline" onClick={() => setSelectedId(null)}>Close</button>}>
        {selected && (
          <div className="space-y-6">
            <InfoNote>
              {selected.source === 'customer'
                ? 'This incident was reported by your team. OnGuard analysts investigate and post updates in this timeline.'
                : 'OnGuard monitoring opened this incident automatically. It is separate from customer-submitted reports.'}
            </InfoNote>

            {/* Progress */}
            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Progress</h3>
              <ol className="mt-3 grid grid-cols-5 gap-1.5">
                {INCIDENT_FLOW.map((s) => {
                  const current = INCIDENT_STATUS[selected.status].step
                  const idx = INCIDENT_STATUS[s].step
                  const done = idx <= current
                  return (
                    <li key={s}>
                      <div className={cx('h-1.5 rounded-full', done ? 'bg-teal' : 'bg-[#E2EAF0]')} />
                      <p className={cx('mt-1.5 text-[10.5px] font-semibold leading-tight', idx === current ? 'text-navy' : done ? 'text-teal' : 'text-muted')}>{STEP_LABEL[s]}</p>
                    </li>
                  )
                })}
              </ol>
            </section>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">What was reported</h3>
              <p className="mt-2 text-sm leading-6 text-ink">{selected.description}</p>
            </section>

            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-line bg-soft/50 p-5">
              <Meta label="Reference"><span className="mono">{selected.ref}</span></Meta>
              <Meta label="Category">{selected.category}</Meta>
              <Meta label="Affected asset">{selected.assetId ? assetName(db, selected.assetId) : 'Not linked to an asset'}</Meta>
              <Meta label="Assigned analyst">{selected.assignee ?? 'Not yet assigned'}</Meta>
              <Meta label="Reported by">{selected.contactName}<span className="block text-[12px] font-normal text-muted">{selected.contactEmail}{selected.contactPhone ? ` · ${selected.contactPhone}` : ''}</span></Meta>
              <Meta label="Last update">{fmtDateTime(selected.updatedAt)}</Meta>
              {selected.resolution && <div className="col-span-2"><Meta label="Resolution">{selected.resolution}</Meta></div>}
            </dl>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Timeline of updates</h3>
              <ol className="mt-3 space-y-0">
                {visibleTimeline.map((t, i) => {
                  const meta = KIND_META[t.kind]
                  const Icon = meta.icon
                  return (
                    <li key={t.id} className="relative flex gap-3.5 pb-5 last:pb-0">
                      {i < visibleTimeline.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-line" />}
                      <span className={cx('relative grid size-8 shrink-0 place-items-center rounded-full', meta.cls)}><Icon size={15} aria-hidden /></span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px]">
                          <span className="font-bold text-navy">{meta.label}</span>
                          <span className="text-muted">· {t.actor}</span>
                          <span className="text-muted">· {fmtDateTime(t.at)}</span>
                        </p>
                        <p className="mt-1 text-[13px] leading-6 text-ink">{t.text}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>

            {/* Reply */}
            {selected.status !== 'closed' && (
              canEdit ? (
                <form onSubmit={sendReply} className="rounded-2xl border border-line bg-soft/50 p-4">
                  <label htmlFor="incident-reply" className="label">Add a reply or more information</label>
                  <textarea id="incident-reply" rows={3} className="field" placeholder="Share what you have noticed, or answer a question from the analyst."
                    value={reply} aria-invalid={!!replyError} onChange={(e) => { setReply(e.target.value); setReplyError('') }} />
                  {replyError && <p className="mt-1.5 text-xs font-medium text-crit">{replyError}</p>}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-[11.5px] leading-4 text-muted">Do not include passwords. Replies are visible to your team and OnGuard analysts.</p>
                    <button type="submit" className="btn-dark btn-sm shrink-0"><Send size={14} aria-hidden />Send reply</button>
                  </div>
                </form>
              ) : <p className="text-[12.5px] text-muted">Your role is read-only (Security Viewer). Ask an owner or administrator to reply.</p>
            )}
            {selected.status === 'closed' && <p className="text-[12.5px] text-muted">This incident is closed. Report a new incident if the problem returns.</p>}
          </div>
        )}
      </Drawer>

      {/* New incident modal */}
      <Modal open={addOpen} onClose={() => { if (!saving) setAddOpen(false) }} title="Report an incident" width="max-w-2xl"
        subtitle="Tell us what happened. An OnGuard analyst reviews every report and replies in the timeline."
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setAddOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="incident-form" className="btn-primary" disabled={saving}>
              {saving ? <><LoaderCircle size={16} className="animate-spin" aria-hidden />Submitting…</> : <><Send size={15} aria-hidden />Submit incident report</>}
            </button>
          </>
        }>
        <form id="incident-form" onSubmit={submitIncident} noValidate className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#F0CDD1] bg-crit-soft px-3.5 py-3 text-[12.5px] leading-5 text-crit">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
            <p><strong className="font-bold">Do not include passwords, card numbers or secret keys.</strong> In this prototype the report is stored in your browser only and is not sent to a real security team.</p>
          </div>
          <Field label="Incident title" htmlFor="inc-title" error={errors.title} required>
            <input id="inc-title" className="field" placeholder="e.g. Guest received a fake payment email" value={form.title} aria-invalid={!!errors.title}
              onChange={(e) => { setForm((f) => ({ ...f, title: e.target.value })); setErrors((x) => ({ ...x, title: '' })) }} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="inc-category" required>
              <select id="inc-category" className="field" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {INCIDENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Affected asset" htmlFor="inc-asset" hint="Optional. Choose the system involved, if you know it.">
              <select id="inc-asset" className="field" value={form.assetId} onChange={(e) => setForm((f) => ({ ...f, assetId: e.target.value }))}>
                <option value="">Not sure / not linked</option>
                {assets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Perceived urgency" htmlFor="inc-severity" required>
            <select id="inc-severity" className="field" value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as Severity }))}>
              {URGENCY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="What happened?" htmlFor="inc-description" error={errors.description} hint="What did you notice, when, and who or what was affected?" required>
            <textarea id="inc-description" rows={4} className="field" value={form.description} aria-invalid={!!errors.description}
              onChange={(e) => { setForm((f) => ({ ...f, description: e.target.value })); setErrors((x) => ({ ...x, description: '' })) }} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Contact name" htmlFor="inc-name" error={errors.contactName} required>
              <input id="inc-name" className="field" autoComplete="name" value={form.contactName} aria-invalid={!!errors.contactName}
                onChange={(e) => { setForm((f) => ({ ...f, contactName: e.target.value })); setErrors((x) => ({ ...x, contactName: '' })) }} />
            </Field>
            <Field label="Contact email" htmlFor="inc-email" error={errors.contactEmail} required>
              <input id="inc-email" type="email" className="field" autoComplete="email" value={form.contactEmail} aria-invalid={!!errors.contactEmail}
                onChange={(e) => { setForm((f) => ({ ...f, contactEmail: e.target.value })); setErrors((x) => ({ ...x, contactEmail: '' })) }} />
            </Field>
            <Field label="Contact phone" htmlFor="inc-phone">
              <input id="inc-phone" type="tel" className="field" autoComplete="tel" value={form.contactPhone}
                onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  )
}

