import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Bell, Building2, ChevronRight, LifeBuoy, Search, Server, ShieldAlert, ShieldCheck, Bug, Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Avatar, Drawer, EmptyState, InfoNote, KpiCard, Meta, PageHeader, ScoreRing, StatusPill,
} from '../../components/ui'
import {
  ASSET_HEALTH, buildEvents, INDUSTRIES, orgScore, PLANS, ROLE_LABEL,
} from '../../utils/security'
import { cx, fmtDate, timeAgo } from '../../utils/format'
import type { OrgStatus, PlanId } from '../../types'

const ORG_STATUS_CLS: Record<OrgStatus, string> = {
  Active: 'bg-[#E3F3EC] text-[#17694A]', Trial: 'bg-med-soft text-med', Suspended: 'bg-crit-soft text-crit',
}

export default function Organizations() {
  const { db, adminUpdateOrg, toast } = useApp()
  const [query, setQuery] = useState('')
  const [industry, setIndustry] = useState('all')
  const [plan, setPlan] = useState<'all' | PlanId>('all')
  const [status, setStatus] = useState<'all' | OrgStatus>('all')
  const location = useLocation()
  const [selectedId, setSelectedId] = useState<string | null>((location.state as { orgId?: string } | null)?.orgId ?? null)

  const events = useMemo(() => buildEvents(db), [db])
  const selected = db.orgs.find((o) => o.id === selectedId) ?? null

  const rows = useMemo(() => db.orgs.map((o) => {
    const assets = db.assets.filter((a) => a.orgId === o.id)
    const sc = orgScore(db, o.id)
    const last = events.find((e) => e.orgId === o.id)
    return { org: o, assets, monitored: assets.filter((a) => a.status === 'monitored').length, score: sc.score, activeAlerts: db.alerts.filter((a) => a.orgId === o.id && a.status !== 'closed').length, lastAt: last?.at ?? null }
  }), [db, events])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (industry !== 'all' && r.org.industry !== industry) return false
      if (plan !== 'all' && r.org.plan !== plan) return false
      if (status !== 'all' && r.org.status !== status) return false
      if (q && !`${r.org.name} ${r.org.industry} ${r.org.location} ${r.org.contactName} ${r.org.contactEmail}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [rows, query, industry, plan, status])

  function toggleSuspend(id: string, name: string, current: OrgStatus) {
    if (current === 'Suspended') {
      adminUpdateOrg(id, { status: 'Active' })
      toast(`${name} reactivated (demo).`, 'success')
    } else {
      adminUpdateOrg(id, { status: 'Suspended' })
      toast(`${name} marked as suspended (demo).`, 'info')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Customer Organizations"
        subtitle="All organizations subscribed to OnGuard in this demonstration. Open an organization to review its profile, posture and assets." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Organizations" value={db.orgs.length} icon={Building2} tone="navy" hint="Fictional demonstration customers" />
        <KpiCard label="Active accounts" value={db.orgs.filter((o) => o.status === 'Active').length} icon={ShieldCheck} tone="green" hint="Full subscription" />
        <KpiCard label="Trial accounts" value={db.orgs.filter((o) => o.status === 'Trial').length} icon={ShieldAlert} tone="amber" hint="Still onboarding" />
        <KpiCard label="Registered assets" value={db.assets.length} icon={Server} tone="teal" hint={`${db.assets.filter((a) => a.status === 'pending').length} awaiting review`} />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search organization or contact" aria-label="Search organizations"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by industry" value={industry} onChange={(e) => setIndustry(e.target.value)}>
          <option value="all">All industries</option>
          {[...new Set([...INDUSTRIES, ...db.orgs.map((o) => o.industry)])].map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by plan" value={plan} onChange={(e) => setPlan(e.target.value as 'all' | PlanId)}>
          <option value="all">All plans</option>
          {PLANS.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by account status" value={status} onChange={(e) => setStatus(e.target.value as 'all' | OrgStatus)}>
          <option value="all">All statuses</option>
          <option value="Active">Active</option>
          <option value="Trial">Trial</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={Search} title="No organizations match your filters" text="Try a different search or clear the filters." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Organization</th>
                  <th scope="col" className="th">Industry</th>
                  <th scope="col" className="th">Plan</th>
                  <th scope="col" className="th">Assets</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th">Security posture</th>
                  <th scope="col" className="th">Last activity</th>
                  <th scope="col" className="th"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map(({ org, monitored, assets, score, activeAlerts, lastAt }) => (
                  <tr key={org.id} onClick={() => setSelectedId(org.id)} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(org.id) }} className="flex cursor-pointer items-center gap-3 text-left">
                        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-soft text-[11.5px] font-extrabold text-navy">{org.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                        <span>
                          <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{org.name}</span>
                          <span className="mt-0.5 block text-[11.5px] text-muted">{org.location}</span>
                        </span>
                      </button>
                    </td>
                    <td className="td text-[13px]">{org.industry}</td>
                    <td className="td"><StatusPill label={org.plan} cls="bg-soft text-navy" /></td>
                    <td className="td"><span className="tnum text-[13px] font-bold text-navy">{monitored}</span><span className="text-[12px] text-muted"> / {assets.length}</span></td>
                    <td className="td"><StatusPill label={org.status} cls={ORG_STATUS_CLS[org.status]} dot /></td>
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E9F0F4]">
                          <div className={cx('h-full rounded-full', score === null ? 'bg-info' : score >= 85 ? 'bg-teal' : score >= 70 ? 'bg-med' : 'bg-crit')} style={{ width: `${score ?? 0}%` }} />
                        </div>
                        <span className="tnum w-7 text-[13px] font-extrabold text-navy">{score ?? '—'}</span>
                      </div>
                      <span className="mt-1 block text-[11px] text-muted">{activeAlerts} active alert{activeAlerts === 1 ? '' : 's'}</span>
                    </td>
                    <td className="td text-[12.5px] text-muted">{lastAt ? timeAgo(lastAt) : 'No events yet'}</td>
                    <td className="td text-right"><ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-[12px] font-medium text-muted">Showing {filtered.length} of {db.orgs.length} fictional organizations.</p>

      {/* Detail drawer */}
      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.name ?? ''} width="max-w-xl"
        eyebrow={selected && (
          <>
            <StatusPill label={selected.plan} cls="bg-soft text-navy" />
            <StatusPill label={selected.status} cls={ORG_STATUS_CLS[selected.status]} dot />
          </>
        )}
        subtitle={selected && <>{selected.industry} · {selected.location}</>}
        footer={selected && (
          <>
            <span className="mr-auto text-[11.5px] text-muted">Account actions are demo-only and saved in this browser.</span>
            {selected.status === 'Suspended' ? (
              <button type="button" className="btn-primary" onClick={() => toggleSuspend(selected.id, selected.name, selected.status)}>
                <ShieldCheck size={16} aria-hidden />Reactivate account
              </button>
            ) : (
              <button type="button" className="btn-danger" onClick={() => toggleSuspend(selected.id, selected.name, selected.status)}>
                <ShieldAlert size={16} aria-hidden />Suspend account
              </button>
            )}
          </>
        )}>
        {selected && <OrgDetail orgId={selected.id} />}
      </Drawer>
    </div>
  )
}

function OrgDetail({ orgId }: { orgId: string }) {
  const { db } = useApp()
  const org = db.orgs.find((o) => o.id === orgId)
  if (!org) return null
  const sc = orgScore(db, org.id)
  const assets = db.assets.filter((a) => a.orgId === org.id)
  const members = db.users.filter((u) => u.orgId === org.id)
  const openFindings = db.vulns.filter((v) => v.orgId === org.id && (v.status === 'open' || v.status === 'in-progress'))
  const activeAlerts = db.alerts.filter((a) => a.orgId === org.id && a.status !== 'closed')
  const openInc = db.incidents.filter((i) => i.orgId === org.id && i.status !== 'resolved' && i.status !== 'closed')
  const tone = sc.standingTone === 'good' ? 'bg-[#E3F3EC] text-[#17694A]' : sc.standingTone === 'warn' ? 'bg-med-soft text-med' : sc.standingTone === 'bad' ? 'bg-crit-soft text-crit' : 'bg-info-soft text-info'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-soft/50 p-5">
        <ScoreRing score={sc.score} size={112} />
        <div className="min-w-0 flex-1">
          <StatusPill label={sc.standing} cls={tone} dot />
          <p className="mt-2 text-[15px] font-extrabold text-navy">{sc.grade} · {sc.score ?? '—'}/100</p>
          <p className="mt-1 text-[12.5px] leading-5 text-muted">Posture score from simulated findings. Onboarding {org.onboarding}% complete.</p>
          <div className="mt-3 h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-[#E2EAF0]">
            <div className="h-full rounded-full bg-teal" style={{ width: `${org.onboarding}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [Server, 'Assets', `${assets.filter((a) => a.status === 'monitored').length}/${assets.length}`],
          [Bell, 'Active alerts', String(activeAlerts.length)],
          [Bug, 'Open findings', String(openFindings.length)],
          [LifeBuoy, 'Open incidents', String(openInc.length)],
        ].map(([Icon, label, value]) => {
          const I = Icon as typeof Server
          return (
            <div key={label as string} className="rounded-xl border border-line p-3.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted"><I size={13} aria-hidden />{label as string}</p>
              <p className="tnum mt-1.5 text-xl font-extrabold text-navy">{value as string}</p>
            </div>
          )
        })}
      </div>

      <p className="text-sm leading-6 text-ink">{org.description}</p>

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-line p-5">
        <Meta label="Primary contact">{org.contactName}</Meta>
        <Meta label="Contact email">{org.contactEmail}</Meta>
        <Meta label="Contact phone">{org.contactPhone}</Meta>
        <Meta label="Website">{org.website}</Meta>
        <Meta label="Address">{org.address}</Meta>
        <Meta label="Customer since">{fmtDate(org.joinedAt)}</Meta>
        <Meta label="Plan">{org.plan} · {org.status}</Meta>
        <Meta label={org.status === 'Trial' ? 'Trial ends' : 'Next renewal'}>{fmtDate(org.renewalAt)}</Meta>
      </dl>

      <section>
        <h3 className="text-[13px] font-bold text-navy">Registered assets <span className="ml-1 text-muted">({assets.length})</span></h3>
        {assets.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-line px-4 py-4 text-[13px] text-muted">No assets registered yet.</p>
        ) : (
          <ul className="mt-2.5 divide-y divide-line rounded-xl border border-line">
            {assets.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-navy">{a.name}</p>
                  <p className="mono mt-0.5 truncate text-[11.5px] text-muted">{a.target}</p>
                </div>
                <span className="hidden text-[11.5px] font-medium text-muted sm:block">{a.type}</span>
                {a.status === 'monitored'
                  ? <StatusPill label={ASSET_HEALTH[a.health].label} cls={ASSET_HEALTH[a.health].cls} dot />
                  : <StatusPill label={a.status === 'pending' ? 'Pending' : 'Not approved'} cls={a.status === 'pending' ? 'bg-med-soft text-med' : 'bg-crit-soft text-crit'} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="flex items-center gap-2 text-[13px] font-bold text-navy"><Users size={15} aria-hidden />Team <span className="font-medium text-muted">({members.length})</span></h3>
        <ul className="mt-2.5 divide-y divide-line rounded-xl border border-line">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={m.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-navy">{m.name}</p>
                <p className="truncate text-[11.5px] text-muted">{m.email}</p>
              </div>
              <StatusPill label={ROLE_LABEL[m.role]} cls="bg-soft text-muted" />
            </li>
          ))}
        </ul>
      </section>

      <InfoNote>This organization is fictional demonstration data. All metrics on this page are simulated.</InfoNote>
    </div>
  )
}
