import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell, Bug, Clock, LoaderCircle, Plus, Search, Server, ShieldAlert, ShieldCheck, TriangleAlert,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, Field, InfoNote, KpiCard, Meta, Modal, PageHeader, SeverityBadge, StatusPill,
} from '../../components/ui'
import {
  ASSET_HEALTH, ASSET_MONITOR_LABEL, ASSET_TYPE_LIST, SEVERITY,
} from '../../utils/security'
import { cx, fmtDate, fmtDateTime, timeAgo } from '../../utils/format'
import { ASSET_ICON } from '../../utils/icons'
import type { Asset, AssetStatus, AssetType } from '../../types'

const HOST_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?::\d{1,5})?$/i

const EMPTY_FORM = { name: '', type: 'Website' as AssetType, target: '', description: '', authorized: false }

export default function Assets() {
  const { db, org, canEdit, addAsset, toast } = useApp()
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | AssetType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  if (!org) return null

  const assets = db.assets.filter((a) => a.orgId === org.id)
  const selected = assets.find((a) => a.id === selectedId) ?? null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return assets.filter((a) => {
      if (typeFilter !== 'all' && a.type !== typeFilter) return false
      if (statusFilter !== 'all' && a.status !== statusFilter) return false
      if (q && !`${a.name} ${a.target} ${a.description} ${a.type}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [assets, query, typeFilter, statusFilter])

  const monitored = assets.filter((a) => a.status === 'monitored')
  const pending = assets.filter((a) => a.status === 'pending')
  const attention = monitored.filter((a) => a.health === 'at-risk' || a.health === 'degraded' || a.health === 'offline')

  function openAdd() {
    setForm(EMPTY_FORM)
    setErrors({})
    setSaving(false)
    setAddOpen(true)
  }

  function submitAdd(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (form.name.trim().length < 2) found.name = 'Enter a name for this asset.'
    if (!form.target.trim()) found.target = 'Enter the domain or hostname.'
    else if (!HOST_RE.test(form.target.trim())) found.target = 'Enter a hostname such as www.example.com or app.example.com:8443.'
    if (!form.authorized) found.authorized = 'Confirm that you are authorized to monitor this asset.'
    setErrors(found)
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0]
      document.getElementById(first === 'authorized' ? 'asset-auth' : `asset-${first}`)?.focus()
      return
    }
    setSaving(true)
    window.setTimeout(() => {
      addAsset({ name: form.name, type: form.type, target: form.target, description: form.description })
      setSaving(false)
      setAddOpen(false)
      toast('Asset submitted. OnGuard will review it before monitoring starts.', 'success')
    }, 550)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Assets"
        subtitle="The websites, servers and applications registered to your organization. All assets and statuses are simulated."
        actions={canEdit
          ? <button type="button" className="btn-primary" onClick={openAdd}><Plus size={16} aria-hidden />Add Asset</button>
          : <span className="chip bg-info-soft text-info">Read-only role · Security Viewer</span>}
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Registered assets" value={assets.length} icon={Server} tone="navy" hint="Websites, servers and applications" />
        <KpiCard label="Monitored" value={monitored.length} icon={ShieldCheck} tone="teal" hint="Approved and under simulated monitoring" />
        <KpiCard label="Pending verification" value={pending.length} icon={Clock} tone="amber" hint="Waiting for an OnGuard analyst" />
        <KpiCard label="Needs attention" value={attention.length} icon={TriangleAlert} tone="red" hint="Degraded or at-risk assets" />
      </div>

      {pending.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F2DDB8] bg-med-soft px-4 py-3 text-[13px] leading-5 text-med">
          <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p><strong className="font-bold">{pending.length} asset{pending.length === 1 ? '' : 's'} awaiting verification.</strong> OnGuard reviews each registration before monitoring starts. In this prototype, an analyst approves registrations from the operations portal.</p>
        </div>
      )}

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search name, hostname or description" aria-label="Search assets"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by asset type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | AssetType)}>
          <option value="all">All types</option>
          {ASSET_TYPE_LIST.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | AssetStatus)}>
          <option value="all">All statuses</option>
          <option value="monitored">Monitored</option>
          <option value="pending">Pending verification</option>
          <option value="rejected">Not approved</option>
        </select>
        <span className="ml-auto text-[12px] font-semibold text-muted">Showing {filtered.length} of {assets.length}</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Search} title={assets.length === 0 ? 'No assets registered yet' : 'No assets match your filters'}
          text={assets.length === 0 ? 'Add your first website or server to start the verification process.' : 'Try a different search or clear the filters.'}
          action={assets.length === 0 && canEdit ? <button type="button" className="btn-primary" onClick={openAdd}><Plus size={16} aria-hidden />Add your first asset</button> : undefined} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {filtered.map((a) => {
            const Icon = ASSET_ICON[a.type]
            const monitor = ASSET_MONITOR_LABEL[a.status]
            const health = ASSET_HEALTH[a.health]
            return (
              <li key={a.id}>
                <button type="button" onClick={() => setSelectedId(a.id)}
                  className="card group flex h-full w-full cursor-pointer flex-col p-5 text-left transition hover:-translate-y-0.5 hover:border-teal/45 hover:shadow-lg hover:shadow-navy/5">
                  <div className="flex items-start gap-3.5">
                    <span className={cx('grid size-11 shrink-0 place-items-center rounded-xl', a.health === 'at-risk' ? 'bg-crit-soft text-crit' : 'bg-soft text-navy')}>
                      <Icon size={20} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-bold text-navy group-hover:text-teal">{a.name}</p>
                          <p className="mt-0.5 text-[12px] font-medium text-muted">{a.type}</p>
                        </div>
                        {a.status === 'monitored'
                          ? <StatusPill label={health.label} cls={health.cls} dot />
                          : <StatusPill label={monitor.label} cls={monitor.cls} />}
                      </div>
                      <p className="mono mt-2.5 truncate text-[12px] font-medium text-teal">{a.target}</p>
                      <p className="mt-2 line-clamp-2 text-[12.5px] leading-5 text-muted">{a.description || 'No description added.'}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11.5px] font-medium text-muted">
                    <span>{a.status === 'monitored' && a.uptime30 !== null ? `30-day uptime ${a.uptime30.toFixed(2)}%` : a.status === 'pending' ? 'Awaiting OnGuard review' : 'Monitoring not active'}</span>
                    <span>{a.lastChecked ? `Checked ${timeAgo(a.lastChecked)}` : 'Not checked yet'}</span>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* Asset detail drawer */}
      <Drawer open={!!selected} onClose={() => setSelectedId(null)} title={selected?.name ?? ''}
        eyebrow={selected && (
          <>
            <StatusPill label={selected.type} cls="bg-soft text-navy" />
            <StatusPill label={ASSET_MONITOR_LABEL[selected.status].label} cls={ASSET_MONITOR_LABEL[selected.status].cls} dot />
          </>
        )}
        subtitle={selected && <span className="mono text-[12.5px] text-teal">{selected.target}</span>}>
        {selected && <AssetDetail asset={selected} />}
      </Drawer>

      {/* Add asset modal */}
      <Modal open={addOpen} onClose={() => { if (!saving) setAddOpen(false) }} title="Add an asset" width="max-w-xl"
        subtitle="Register a system you own or are authorized to protect. OnGuard reviews each registration before monitoring starts."
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setAddOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="add-asset-form" className="btn-primary" disabled={saving}>
              {saving ? <><LoaderCircle size={16} className="animate-spin" aria-hidden />Submitting…</> : <>Submit for verification</>}
            </button>
          </>
        }>
        <form id="add-asset-form" onSubmit={submitAdd} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Asset name" htmlFor="asset-name" error={errors.name} required>
              <input id="asset-name" className="field" placeholder="e.g. Booking Portal" value={form.name} aria-invalid={!!errors.name}
                onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors((x) => ({ ...x, name: '' })) }} />
            </Field>
            <Field label="Asset type" htmlFor="asset-type" required>
              <select id="asset-type" className="field" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as AssetType }))}>
                {ASSET_TYPE_LIST.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Domain or hostname" htmlFor="asset-target" error={errors.target} hint="For example www.yourcompany.com or app.yourcompany.com:8443" required>
            <input id="asset-target" className="field mono" placeholder="www.example.com" value={form.target} aria-invalid={!!errors.target} autoCapitalize="none" spellCheck={false}
              onChange={(e) => { setForm((f) => ({ ...f, target: e.target.value })); setErrors((x) => ({ ...x, target: '' })) }} />
          </Field>
          <Field label="Description" htmlFor="asset-description" hint="Optional. What does this asset do and who uses it?">
            <textarea id="asset-description" rows={3} className="field" placeholder="e.g. Online room reservations and deposit payments" value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </Field>
          <div className="rounded-xl border border-line bg-soft/70 p-4">
            <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-5 text-ink">
              <input id="asset-auth" type="checkbox" className="mt-0.5 size-4 shrink-0 cursor-pointer accent-teal" checked={form.authorized}
                aria-invalid={!!errors.authorized} aria-describedby={errors.authorized ? 'asset-auth-error' : undefined}
                onChange={(e) => { setForm((f) => ({ ...f, authorized: e.target.checked })); setErrors((x) => ({ ...x, authorized: '' })) }} />
              <span><strong className="font-bold text-navy">Authorization confirmation.</strong> I confirm that my organization owns this asset, or that we have written permission from its owner to have it monitored by OnGuard.</span>
            </label>
            {errors.authorized && <p id="asset-auth-error" className="mt-2 text-xs font-medium text-crit">{errors.authorized}</p>}
          </div>
          <InfoNote>This prototype does not perform any network scans. The asset is stored as a pending registration for an OnGuard analyst to review.</InfoNote>
        </form>
      </Modal>
    </div>
  )
}

function AssetDetail({ asset }: { asset: Asset }) {
  const { db, org } = useApp()
  if (!org) return null
  const health = ASSET_HEALTH[asset.health]
  const findings = db.vulns.filter((v) => v.assetId === asset.id && (v.status === 'open' || v.status === 'in-progress'))
  const activeAlerts = db.alerts.filter((a) => a.assetId === asset.id && (a.status === 'new' || a.status === 'acknowledged' || a.status === 'investigating'))

  return (
    <div className="space-y-6">
      {asset.status === 'pending' && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F2DDB8] bg-med-soft px-4 py-3 text-[13px] leading-5 text-med">
          <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p><strong className="font-bold">Awaiting verification.</strong> An OnGuard analyst will confirm ownership and authorization before monitoring starts. No action is needed from you.</p>
        </div>
      )}
      {asset.status === 'rejected' && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F0CDD1] bg-crit-soft px-4 py-3 text-[13px] leading-5 text-crit">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p><strong className="font-bold">Registration not approved.</strong> OnGuard could not verify authorization for this asset. Contact your account contact for details.</p>
        </div>
      )}

      <p className="text-sm leading-6 text-ink">{asset.description || 'No description was added for this asset.'}</p>

      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 rounded-2xl border border-line bg-soft/50 p-5">
        <Meta label="Asset type">{asset.type}</Meta>
        <Meta label="Monitoring status">{ASSET_MONITOR_LABEL[asset.status].label}</Meta>
        <Meta label="Health">{asset.status === 'monitored' ? <StatusPill label={health.label} cls={health.cls} dot /> : 'Not available yet'}</Meta>
        <Meta label="Last checked">{asset.lastChecked ? fmtDateTime(asset.lastChecked) : 'Not checked yet'}</Meta>
        <Meta label="30-day uptime">{asset.uptime30 !== null ? `${asset.uptime30.toFixed(2)}%` : '—'}</Meta>
        <Meta label="Average response">{asset.responseMs !== null ? `${asset.responseMs} ms` : '—'}</Meta>
        <Meta label="Registered">{fmtDate(asset.createdAt)}</Meta>
        <Meta label="Approved">{asset.approvedAt ? fmtDate(asset.approvedAt) : 'Pending'}</Meta>
      </dl>

      <div>
        <h3 className="flex items-center justify-between text-[13px] font-bold text-navy">
          Open findings on this asset <span className="chip bg-soft text-muted">{findings.length}</span>
        </h3>
        {findings.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-line px-4 py-4 text-[13px] text-muted">No open simulated findings on this asset.</p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {findings.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3">
                <Link to="/app/vulnerabilities" className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-navy hover:text-teal">{v.title}</span>
                  <span className="mt-0.5 block text-[11.5px] text-muted">Detected {fmtDate(v.detectedAt)} · {v.category}</span>
                </Link>
                <SeverityBadge severity={v.severity} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-line p-4">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted"><Bug size={13} aria-hidden />Open findings</p>
          <p className="tnum mt-1.5 text-2xl font-extrabold text-navy">{findings.length}</p>
        </div>
        <div className="rounded-xl border border-line p-4">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted"><Bell size={13} aria-hidden />Active alerts</p>
          <p className="tnum mt-1.5 text-2xl font-extrabold text-navy">{activeAlerts.length}</p>
        </div>
      </div>

      <InfoNote>All monitoring results for this asset are simulated demonstration data. Findings shown here are not verified vulnerabilities in a real system.</InfoNote>

      {findings.length > 0 && (
        <div className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          Severity mix:
          {[...new Set(findings.map((f) => f.severity))].map((s) => (
            <span key={s} className={cx('chip', SEVERITY[s].bg, SEVERITY[s].text)}>{SEVERITY[s].label}</span>
          ))}
        </div>
      )}
    </div>
  )
}
