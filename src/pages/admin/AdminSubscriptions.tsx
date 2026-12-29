import { useMemo, useState } from 'react'
import { Building2, CreditCard, Search, ShieldAlert, ShieldCheck, TrendingUp } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { CardHeader, EmptyState, KpiCard, PageHeader, StatusPill } from '../../components/ui'
import { orgScore, PLANS } from '../../utils/security'
import { cx, fmtDate } from '../../utils/format'
import type { OrgStatus, PlanId } from '../../types'

const ORG_STATUS_CLS: Record<OrgStatus, string> = {
  Active: 'bg-[#E3F3EC] text-[#17694A]', Trial: 'bg-med-soft text-med', Suspended: 'bg-crit-soft text-crit',
}

export default function AdminSubscriptions() {
  const { db, adminUpdateOrg, toast } = useApp()
  const [query, setQuery] = useState('')
  const [planFilter, setPlanFilter] = useState<'all' | PlanId>('all')

  const rows = useMemo(() => db.orgs.map((o) => {
    const assets = db.assets.filter((a) => a.orgId === o.id)
    return { org: o, monitored: assets.filter((a) => a.status === 'monitored').length, total: assets.length, score: orgScore(db, o.id).score }
  }), [db])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (planFilter !== 'all' && r.org.plan !== planFilter) return false
      if (q && !`${r.org.name} ${r.org.industry} ${r.org.contactName} ${r.org.contactEmail}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [rows, query, planFilter])

  function changePlan(id: string, name: string, plan: PlanId) {
    adminUpdateOrg(id, { plan })
    toast(`${name} moved to the ${plan} plan (demo). The customer sees the change in their Subscription page.`, 'success')
  }

  function changeStatus(id: string, name: string, status: OrgStatus) {
    adminUpdateOrg(id, { status })
    toast(`${name} account is now marked as ${status} (demo).`, 'info')
  }

  const active = db.orgs.filter((o) => o.status === 'Active').length
  const trials = db.orgs.filter((o) => o.status === 'Trial').length
  const suspended = db.orgs.filter((o) => o.status === 'Suspended').length
  const avgOnboarding = db.orgs.length ? Math.round(db.orgs.reduce((s, o) => s + o.onboarding, 0) / db.orgs.length) : 0

  return (
    <div className="space-y-5">
      <PageHeader title="Subscriptions & Accounts"
        subtitle="Customer accounts, plans, account status and onboarding progress. All plans and accounts are illustrative demonstration data. No real billing exists." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Customer accounts" value={db.orgs.length} icon={Building2} tone="navy" hint={`Average onboarding ${avgOnboarding}% complete`} />
        <KpiCard label="Active" value={active} icon={ShieldCheck} tone="green" hint="Full subscription" />
        <KpiCard label="Trial" value={trials} icon={TrendingUp} tone="amber" hint="Still in onboarding or evaluation" />
        <KpiCard label="Suspended" value={suspended} icon={ShieldAlert} tone="red" hint="Access paused by OnGuard" />
      </div>

      <section className="card p-5 sm:p-6">
        <CardHeader title="Plan mix" hint="How customer organizations are distributed across plans (illustrative)" action={<span className="grid size-8 place-items-center rounded-lg bg-soft text-navy"><CreditCard size={15} aria-hidden /></span>} />
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          {PLANS.map((p) => {
            const count = db.orgs.filter((o) => o.plan === p.id).length
            const pct = db.orgs.length ? Math.round((count / db.orgs.length) * 100) : 0
            return (
              <div key={p.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[13.5px] font-bold text-navy">{p.id}</p>
                  <p className="text-[12.5px] text-muted"><span className="tnum mr-1 text-base font-extrabold text-navy">{count}</span>customer{count === 1 ? '' : 's'} · {pct}%</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E9F0F4]">
                  <div className={cx('h-full rounded-full', p.featured ? 'bg-[linear-gradient(90deg,#3BA7B3,#087E8B)]' : 'bg-navy/70')} style={{ width: `${count ? Math.max(6, pct) : 0}%` }} />
                </div>
                <p className="mt-2 text-[11.5px] text-muted">{p.assetLimit ? `Up to ${p.assetLimit} monitored assets · ` : 'Custom coverage · '}Contact us for pricing</p>
              </div>
            )
          })}
        </div>
      </section>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search account, industry or contact" aria-label="Search accounts"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by plan" value={planFilter} onChange={(e) => setPlanFilter(e.target.value as 'all' | PlanId)}>
          <option value="all">All plans</option>
          {PLANS.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={Search} title="No accounts match your filters" text="Try a different search or clear the plan filter." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Organization</th>
                  <th scope="col" className="th">Plan</th>
                  <th scope="col" className="th">Account status</th>
                  <th scope="col" className="th">Monitored assets</th>
                  <th scope="col" className="th">Onboarding</th>
                  <th scope="col" className="th">{'Renewal / trial end'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map(({ org, monitored, total }) => {
                  const limit = PLANS.find((p) => p.id === org.plan)?.assetLimit ?? null
                  return (
                    <tr key={org.id} className="transition hover:bg-soft/50">
                      <td className="td">
                        <p className="text-[13.5px] font-bold text-navy">{org.name}</p>
                        <p className="mt-0.5 text-[11.5px] text-muted">{org.industry} · {org.contactName}</p>
                      </td>
                      <td className="td">
                        <select aria-label={`Plan for ${org.name}`} className="field !w-auto !py-1.5 !text-[12.5px] font-semibold" value={org.plan}
                          onChange={(e) => changePlan(org.id, org.name, e.target.value as PlanId)}>
                          {PLANS.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
                        </select>
                      </td>
                      <td className="td">
                        <select aria-label={`Account status for ${org.name}`} className="field !w-auto !py-1.5 !text-[12.5px] font-semibold" value={org.status}
                          onChange={(e) => changeStatus(org.id, org.name, e.target.value as OrgStatus)}>
                          <option value="Active">Active</option>
                          <option value="Trial">Trial</option>
                          <option value="Suspended">Suspended</option>
                        </select>
                      </td>
                      <td className="td">
                        <span className="tnum text-[13px] font-bold text-navy">{monitored}</span>
                        <span className="text-[12px] text-muted"> / {limit ?? 'custom'} · {total} registered</span>
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E9F0F4]">
                            <div className={cx('h-full rounded-full', org.onboarding >= 100 ? 'bg-teal' : 'bg-med')} style={{ width: `${org.onboarding}%` }} />
                          </div>
                          <span className="tnum w-9 text-[12.5px] font-bold text-navy">{org.onboarding}%</span>
                        </div>
                        {org.onboarding < 100 && <span className="mt-1 block text-[11px] text-muted">Still onboarding</span>}
                      </td>
                      <td className="td whitespace-nowrap">
                        <span className="block text-[13px] text-ink">{fmtDate(org.renewalAt)}</span>
                        <span className="block text-[11.5px] text-muted">{org.status === 'Trial' ? 'Trial ends · illustrative' : 'Next renewal · illustrative'}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-[12px] font-medium text-muted">
        <span>Showing {filtered.length} of {db.orgs.length} customer accounts.</span>
        <span className="flex items-center gap-1.5"><StatusPill label="Active" cls={ORG_STATUS_CLS.Active} dot />full subscription</span>
        <span className="flex items-center gap-1.5"><StatusPill label="Trial" cls={ORG_STATUS_CLS.Trial} dot />evaluation period</span>
        <span className="flex items-center gap-1.5"><StatusPill label="Suspended" cls={ORG_STATUS_CLS.Suspended} dot />access paused</span>
      </div>
    </div>
  )
}
