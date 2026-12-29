import { useMemo, useState } from 'react'
import {
  ArrowRight, Bell, Check, CreditCard, Send, ShieldCheck, Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { CardHeader, InfoNote, Modal, PageHeader, StatusPill } from '../../components/ui'
import { PLANS, planById } from '../../utils/security'
import { cx, fmtDate, plural } from '../../utils/format'
import type { PlanId } from '../../types'

type Target = PlanId | 'custom'

export default function Subscription() {
  const { db, org, toast } = useApp()
  const [target, setTarget] = useState<Target | null>(null)
  const [note, setNote] = useState('')

  const plan = planById(org?.plan ?? 'Professional')

  const history = useMemo(() => {
    const now = new Date()
    return [1, 2, 3].map((i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      return {
        period: d.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
        description: `${org?.plan ?? 'Professional'} plan — monthly service fee`,
        ref: 'Service agreement',
      }
    })
  }, [org?.plan])

  if (!org) return null

  const assets = db.assets.filter((a) => a.orgId === org.id)
  const monitored = assets.filter((a) => a.status === 'monitored').length
  const limit = plan.assetLimit
  const usagePct = limit ? Math.min(100, Math.round((monitored / limit) * 100)) : null
  const notif = db.notifications[org.id]
  const channelsOn = notif ? [notif.email.enabled, notif.telegram.enabled, notif.sms.enabled].filter(Boolean).length : 0
  const members = db.users.filter((u) => u.orgId === org.id && u.status === 'active').length

  function confirmRequest() {
    if (!target) return
    if (target === 'custom') toast('Custom plan request recorded (demo). Our team will contact you to scope your coverage.', 'success')
    else toast(`Request to move to the ${target} plan recorded (demo). Our team will confirm coverage and pricing.`, 'success')
    setTarget(null)
    setNote('')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Subscription"
        subtitle="Your OnGuard service plan, usage and renewal information. Subscription and billing details shown here are illustrative sample data." />

      <div className="grid grid-cols-12 gap-5">
        {/* Current plan */}
        <section className="card relative col-span-12 overflow-hidden border-0 bg-[linear-gradient(135deg,#102C43_0%,#123A56_56%,#0C4A57_100%)] p-6 text-white shadow-xl shadow-navy/15 sm:p-8 xl:col-span-7">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[#2FB6C1]/25 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-[#1D5E86]/30 blur-3xl" />
          <div className="relative">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8FD8DF]">Current subscription</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <h2 className="text-[36px] font-extrabold leading-none !text-white">{plan.id}</h2>
              <StatusPill label={org.status} cls="bg-white/15 text-white" dot />
            </div>
            <p className="mt-3 max-w-lg text-sm leading-6 text-[#C4DAE9]">{plan.tagline}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-4 py-4 backdrop-blur-sm">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8FB0C7]">Price</p>
                <p className="mt-1.5 text-[17px] font-extrabold text-white">Contact us for pricing</p>
                <p className="mt-1 text-[11.5px] leading-4 text-[#A9C6DA]">Confirmed in your service agreement.</p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-4 py-4 backdrop-blur-sm">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8FB0C7]">{org.status === 'Trial' ? 'Trial ends' : 'Next renewal'}</p>
                <p className="mt-1.5 text-[17px] font-extrabold text-white">{fmtDate(org.renewalAt)}</p>
                <p className="mt-1 text-[11.5px] leading-4 text-[#A9C6DA]">{org.status === 'Trial' ? '14-day demonstration trial.' : `Renews monthly · OnGuard will confirm before renewal.`}</p>
              </div>
            </div>

            <ul className="mt-6 grid gap-x-6 gap-y-2.5 border-t border-white/15 pt-5 sm:grid-cols-2">
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[13px] leading-5 text-[#DCEAF3]">
                  <Check size={15} className="mt-0.5 shrink-0 text-[#6ECBD4]" aria-hidden />{f}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" className="btn bg-white text-navy hover:bg-[#EAF2F7]" onClick={() => document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' })}>
                Compare plans
              </button>
              <button type="button" className="btn border border-white/25 bg-transparent text-white hover:bg-white/10" onClick={() => setTarget('custom')}>
                Request custom plan
              </button>
            </div>
          </div>
        </section>

        {/* Usage */}
        <section className="card col-span-12 p-5 sm:p-6 xl:col-span-5">
          <CardHeader title="Plan usage" hint="Based on your current workspace" action={<span className="grid size-8 place-items-center rounded-lg bg-soft text-navy"><CreditCard size={15} aria-hidden /></span>} />
          <div className="mt-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-semibold text-muted">Monitored assets</p>
                <p className="tnum mt-1 text-[26px] font-extrabold leading-none text-navy">{monitored}<span className="ml-1.5 text-[13px] font-semibold text-muted">{limit ? `of ${limit}` : 'assets · custom limit'}</span></p>
              </div>
              <span className="chip bg-soft text-muted">{plan.id}</span>
            </div>
            {usagePct !== null && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E9F0F4]">
                <div className={cx('h-full rounded-full transition-all', usagePct >= 90 ? 'bg-med' : 'bg-[linear-gradient(90deg,#3BA7B3,#087E8B)]')} style={{ width: `${Math.max(3, usagePct)}%` }} />
              </div>
            )}
            <p className="mt-2 text-[11.5px] leading-5 text-muted">
              {limit ? `${limit - monitored > 0 ? `${limit - monitored} more asset${limit - monitored === 1 ? '' : 's'} can be monitored on ${plan.id}.` : 'Your plan asset limit is reached. Request a change to add more.'}` : 'Enterprise coverage is designed around the assets you register.'}
              {' '}{assets.filter((a) => a.status === 'pending').length > 0 && `(${assets.filter((a) => a.status === 'pending').length} pending verification)`}
            </p>
          </div>

          <dl className="mt-5 space-y-3.5 border-t border-line pt-4">
            {[
              { icon: Bell, label: 'Alert channels switched on', value: `${channelsOn} of 3` },
              { icon: Users, label: 'Active team members', value: plural(members, 'member') },
              { icon: ShieldCheck, label: 'Account status', value: org.status },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2.5 text-[13px] font-medium text-muted"><row.icon size={15} className="text-navy" aria-hidden />{row.label}</dt>
                <dd className="text-[13px] font-bold text-navy">{row.value}</dd>
              </div>
            ))}
          </dl>

          <InfoNote className="mt-5">Limits and renewal dates are illustrative for this demonstration. No payment is processed.</InfoNote>
        </section>
      </div>

      {/* Plans */}
      <section id="plans" className="scroll-mt-24 space-y-4">
        <div>
          <h2 className="text-[19px] font-extrabold">Available plans</h2>
          <p className="mt-1 text-sm text-muted">Proposed plans. Final coverage and price are confirmed in your quote.</p>
        </div>
        <div className="grid items-stretch gap-4 lg:grid-cols-3">
          {PLANS.map((p) => {
            const isCurrent = p.id === org.plan
            return (
              <article key={p.id} className={cx('relative flex flex-col rounded-2xl border p-6 transition', isCurrent ? 'border-teal bg-white shadow-lg shadow-teal/10 ring-1 ring-teal' : 'border-line bg-white hover:border-teal/40 hover:shadow-md hover:shadow-navy/5')}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-teal">{p.featured ? 'Most popular' : '\u00A0'}</p>
                    <h3 className="mt-1 text-xl font-extrabold">{p.id}</h3>
                  </div>
                  {isCurrent && <StatusPill label="Current plan" cls="bg-teal text-white" />}
                </div>
                <p className="mt-2 text-[13px] leading-5 text-muted lg:min-h-10">{p.tagline}</p>
                <p className="mt-4 text-[15px] font-extrabold text-navy">Contact us for pricing</p>
                <p className="mt-1 text-[12px] font-semibold text-muted">{p.assetLimit ? `Up to ${p.assetLimit} monitored assets` : 'Custom asset coverage'}</p>
                <ul className="my-5 space-y-2.5 border-t border-line pt-5">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2.5 text-[13px] leading-5 text-ink"><Check size={15} className="mt-0.5 shrink-0 text-teal" aria-hidden />{f}</li>
                  ))}
                </ul>
                <div className="mt-auto">
                  {isCurrent ? (
                    <button type="button" className="btn-soft w-full" disabled>Current plan</button>
                  ) : (
                    <button type="button" className={cx('w-full', p.featured ? 'btn-primary' : 'btn-outline')} onClick={() => setTarget(p.id === 'Enterprise' ? 'custom' : p.id)}>
                      {p.id === 'Enterprise' ? 'Request custom plan' : `Request ${p.id}`}<ArrowRight size={15} aria-hidden />
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Billing history */}
      <section className="card overflow-hidden">
        <div className="p-5 sm:p-6">
          <CardHeader title="Billing history" hint="Illustrative records — no invoices have been issued and no payments are processed." />
        </div>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead className="border-b border-line bg-soft/70">
              <tr>
                <th scope="col" className="th">Period</th>
                <th scope="col" className="th">Description</th>
                <th scope="col" className="th">Reference</th>
                <th scope="col" className="th">Amount</th>
                <th scope="col" className="th">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {history.map((h) => (
                <tr key={h.period} className="transition hover:bg-soft/50">
                  <td className="td whitespace-nowrap font-semibold">{h.period}</td>
                  <td className="td text-[13px]">{h.description}</td>
                  <td className="td text-[13px] text-muted">{h.ref}</td>
                  <td className="td text-[13px] font-semibold">Per agreement</td>
                  <td className="td"><StatusPill label="Sample record" cls="bg-info-soft text-info" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line px-5 py-4 sm:px-6">
          <p className="flex items-start gap-2 text-[12px] leading-5 text-muted">
            <Send size={14} className="mt-0.5 shrink-0 text-teal" aria-hidden />
            In production, invoices would be issued under your service agreement and this table would list real payment references. Nothing here is a real charge.
          </p>
        </div>
      </section>

      {/* Request modal */}
      <Modal open={target !== null} onClose={() => setTarget(null)} width="max-w-md"
        title={target === 'custom' ? 'Request a custom plan' : `Request the ${target ?? ''} plan`}
        subtitle={target === 'custom' ? 'Tell us what you need to protect. An OnGuard specialist will prepare a scoped quote.' : 'This records a request for the demo. Your plan is not changed and no payment is taken.'}
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setTarget(null)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={confirmRequest}>{target === 'custom' ? 'Send request' : 'Record request'}</button>
          </>
        }>
        <div className="space-y-4">
          {target && target !== 'custom' && (
            <div className="rounded-xl border border-line bg-soft/60 p-4 text-[13px] leading-6 text-ink">
              <p className="font-bold text-navy">{plan.id} → {target}</p>
              <p className="mt-1 text-muted">Final coverage, onboarding steps and price are confirmed in writing before anything changes.</p>
            </div>
          )}
          <div>
            <label htmlFor="plan-note" className="label">{target === 'custom' ? 'What would you like to protect?' : 'Anything we should know? (optional)'}</label>
            <textarea id="plan-note" rows={4} className="field" placeholder={target === 'custom' ? 'e.g. 3 branches, 12 servers, two websites and a payment API' : 'e.g. We plan to add two more assets next quarter'}
              value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <InfoNote>Demonstration only: the request is not stored or sent to OnGuard.</InfoNote>
        </div>
      </Modal>
    </div>
  )
}
