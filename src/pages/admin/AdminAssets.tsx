import { useMemo, useState } from 'react'
import { Check, ChevronRight, Clock, Search, Server, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, InfoNote, KpiCard, Meta, PageHeader, SeverityBadge, StatusPill,
} from '../../components/ui'
import { ASSET_HEALTH, ASSET_MONITOR_LABEL, orgName } from '../../utils/security'
import { cx, fmtDate, fmtDateTime, timeAgo } from '../../utils/format'
import type { Asset, AssetStatus } from '../../types'

export default function AdminAssets() {
  const { db, reviewAsset, toast } = useApp()
  const [query, setQuery] = useState('')
  const [orgFilter, setOrgFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = db.assets.find((a) => a.id === selectedId) ?? null
  const monitored = db.assets.filter((a) => a.status === 'monitored')
  const pending = db.assets.filter((a) => a.status === 'pending')
  const attention = monitored.filter((a) => a.health !== 'healthy')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return db.assets
      .filter((a) => {
        if (orgFilter !== 'all' && a.orgId !== orgFilter) return false
        if (statusFilter !== 'all' && a.status !== statusFilter) return false
        if (q && !`${a.name} ${a.target} ${a.type} ${orgName(db, a.orgId)}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1
        if (b.status === 'pending' && a.status !== 'pending') return 1
        return b.createdAt.localeCompare(a.createdAt)
      })
  }, [db, query, orgFilter, statusFilter])

  function decide(decision: 'approve' | 'reject') {
    if (!selected) return
    reviewAsset(selected.id, decision)
    if (decision === 'approve') toast(`${selected.name} approved. Simulated monitoring starts on the next check cycle.`, 'success')
    else toast(`${selected.name} registration rejected (demo).`, 'info')
    setSelectedId(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Asset Oversight"
        subtitle="Every asset registered across customer organizations. Review pending registrations before monitoring starts. All customers and assets here are fictional demonstration data." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Registered assets" value={db.assets.length} icon={Server} tone="navy" hint={`Across ${db.orgs.length} organizations`} />
        <KpiCard label="Monitored" value={monitored.length} icon={ShieldCheck} tone="teal" hint="Approved and receiving simulated checks" />
        <KpiCard label="Awaiting review" value={pending.length} icon={Clock} tone="amber" hint="Pending customer registrations" />
        <KpiCard label="Need attention" value={attention.length} icon={ShieldAlert} tone="red" hint="Degraded or at-risk monitored assets" />
      </div>

      {pending.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F2DDB8] bg-med-soft px-4 py-3 text-[13px] leading-5 text-med">
          <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p><strong className="font-bold">{pending.length} registration{pending.length === 1 ? '' : 's'} waiting for review.</strong> Check that each customer owns or is authorized to monitor the asset before approving.</p>
        </div>
      )}

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search asset, hostname or organization" aria-label="Search assets"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by organization" value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
          <option value="all">All organizations</option>
          {db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by monitoring status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | AssetStatus)}>
          <option value="all">All statuses</option>
          <option value="pending">Awaiting review</option>
          <option value="monitored">Monitored</option>
          <option value="rejected">Not approved</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={Search} title="No assets match your filters" text="Try a different search or clear the organization and status filters." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Asset</th>
                  <th scope="col" className="th">Organization</th>
                  <th scope="col" className="th">Monitoring status</th>
                  <th scope="col" className="th">Health</th>
                  <th scope="col" className="th">Last checked</th>
                  <th scope="col" className="th">Registered</th>
                  <th scope="col" className="th"><span className="sr-only">Review</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((a) => (
                  <tr key={a.id} onClick={() => setSelectedId(a.id)} className={cx('group cursor-pointer transition hover:bg-soft/60', a.status === 'pending' && 'bg-[#FFFBF3]')}>
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedId(a.id) }} className="cursor-pointer text-left">
                        <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{a.name}</span>
                        <span className="mt-0.5 block text-[11.5px] text-muted">{a.type} · <span className="mono">{a.target}</span></span>
                      </button>
                    </td>
                    <td className="td text-[13px]">{orgName(db, a.orgId)}</td>
                    <td className="td"><StatusPill label={ASSET_MONITOR_LABEL[a.status].label} cls={ASSET_MONITOR_LABEL[a.status].cls} dot /></td>
                    <td className="td">
                      {a.status === 'monitored'
                        ? <StatusPill label={ASSET_HEALTH[a.health].label} cls={ASSET_HEALTH[a.health].cls} dot />
                        : <span className="text-[12.5px] text-muted">—</span>}
                    </td>
                    <td className="td text-[12.5px] text-muted">{a.lastChecked ? timeAgo(a.lastChecked) : 'Not checked yet'}</td>
                    <td className="td whitespace-nowrap text-[12.5px] text-muted">{fmtDate(a.createdAt)}</td>
                    <td className="td text-right">
                      {a.status === 'pending'
                        ? <span className="btn-primary btn-sm pointer-events-none">Review</span>
                        : <ChevronRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-[12px] font-medium text-muted">Showing {filtered.length} of {db.assets.length} registered assets. Pending registrations are listed first.</p>

      {/* Asset drawer */}
      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.name ?? ''} width="max-w-lg"
        eyebrow={selected && (
          <>
            <StatusPill label={selected.type} cls="bg-soft text-navy" />
            <StatusPill label={ASSET_MONITOR_LABEL[selected.status].label} cls={ASSET_MONITOR_LABEL[selected.status].cls} dot />
          </>
        )}
        subtitle={selected && <>{orgName(db, selected.orgId)} · <span className="mono">{selected.target}</span></>}
        footer={selected && (
          selected.status === 'pending' ? (
            <>
              <span className="mr-auto hidden text-[11.5px] text-muted sm:block">Decision is saved in this browser (demo).</span>
              <button type="button" className="btn-danger" onClick={() => decide('reject')}><X size={15} aria-hidden />Reject registration</button>
              <button type="button" className="btn-primary" onClick={() => decide('approve')}><Check size={15} aria-hidden />Approve and start monitoring</button>
            </>
          ) : <button type="button" className="btn-outline" onClick={() => setSelectedId(null)}>Close</button>
        )}>
        {selected && <AssetReview asset={selected} />}
      </Drawer>
    </div>
  )
}

function AssetReview({ asset }: { asset: Asset }) {
  const { db } = useApp()
  const health = ASSET_HEALTH[asset.health]
  const findings = db.vulns.filter((v) => v.assetId === asset.id && (v.status === 'open' || v.status === 'in-progress'))
  const openAlerts = db.alerts.filter((a) => a.assetId === asset.id && a.status !== 'closed')

  return (
    <div className="space-y-6">
      {asset.status === 'pending' && (
        <div className="rounded-2xl border border-[#F2DDB8] bg-[#FFFBF2] p-4">
          <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-med"><ShieldAlert size={14} aria-hidden />Review checklist</h3>
          <ul className="mt-2.5 space-y-2 text-[13px] leading-5 text-ink">
            <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-teal" aria-hidden />The customer confirmed they own or are authorized to monitor this asset.</li>
            <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-teal" aria-hidden />The hostname does not belong to a third party or a public service you do not control.</li>
            <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-teal" aria-hidden />Approving starts simulated monitoring on the next check cycle in this demo. No real scans run.</li>
          </ul>
        </div>
      )}

      <p className="text-sm leading-6 text-ink">{asset.description || 'No description was provided by the customer.'}</p>

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-line bg-soft/50 p-5">
        <Meta label="Organization">{orgName(db, asset.orgId)}</Meta>
        <Meta label="Asset type">{asset.type}</Meta>
        <Meta label="Monitoring status">{ASSET_MONITOR_LABEL[asset.status].label}</Meta>
        <Meta label="Health">{asset.status === 'monitored' ? <StatusPill label={health.label} cls={health.cls} dot /> : 'Not available'}</Meta>
        <Meta label="Registered">{fmtDateTime(asset.createdAt)}</Meta>
        <Meta label="Approved">{asset.approvedAt ? fmtDateTime(asset.approvedAt) : 'Not yet'}</Meta>
        <Meta label="Last checked">{asset.lastChecked ? fmtDateTime(asset.lastChecked) : 'Not checked yet'}</Meta>
        <Meta label="30-day uptime">{asset.uptime30 !== null ? `${asset.uptime30.toFixed(2)}%` : '—'}</Meta>
      </dl>

      {asset.status !== 'pending' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">Open findings</p>
            <p className="tnum mt-1.5 text-2xl font-extrabold text-navy">{findings.length}</p>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">Active alerts</p>
            <p className="tnum mt-1.5 text-2xl font-extrabold text-navy">{openAlerts.length}</p>
          </div>
        </div>
      )}

      {findings.length > 0 && (
        <section>
          <h3 className="text-[13px] font-bold text-navy">Open findings on this asset</h3>
          <ul className="mt-2.5 space-y-2">
            {findings.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-navy">{v.title}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">Detected {fmtDate(v.detectedAt)} · {v.category}</p>
                </div>
                <SeverityBadge severity={v.severity} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <InfoNote>Simulated demonstration asset. Review decisions update the customer portal in this browser only.</InfoNote>
    </div>
  )
}
