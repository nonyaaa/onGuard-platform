import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Building2, Check, CircleCheck, LogOut, ShieldCheck } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Avatar, Field, Logo } from '../../components/ui'
import { INDUSTRIES, PLANS } from '../../utils/security'
import type { PlanId } from '../../types'
import { cx } from '../../utils/format'

const STEPS = ['Organization', 'Plan', 'Review']

export default function Onboarding() {
  const { user, org, completeOnboarding, logout, toast } = useApp()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    name: '', industry: '', location: 'Addis Ababa, Ethiopia', website: '', address: '', description: '',
    contactName: user?.name ?? '', contactPhone: '', plan: 'Professional' as PlanId,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!user) navigate('/login', { replace: true })
    else if (user.role === 'platform_admin') navigate('/admin', { replace: true })
    else if (user.orgId) navigate('/app', { replace: true })
  }, [user, navigate])

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
  }

  function next() {
    if (step === 0) {
      const found: Record<string, string> = {}
      if (form.name.trim().length < 2) found.name = 'Enter your organization name.'
      if (!form.industry) found.industry = 'Choose an industry.'
      if (form.location.trim().length < 2) found.location = 'Enter your city and country.'
      if (form.contactName.trim().length < 2) found.contactName = 'Enter a primary contact name.'
      setErrors(found)
      if (Object.keys(found).length) return
    }
    setStep((s) => Math.min(2, s + 1))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    completeOnboarding({ ...form, plan: form.plan })
    toast('Workspace created. Add your first asset to begin.', 'success')
    navigate('/app', { replace: true })
  }

  const selectedPlan = useMemo(() => PLANS.find((p) => p.id === form.plan) ?? PLANS[1]!, [form.plan])

  if (!user || user.role === 'platform_admin' || user.orgId || org) return null

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#F3F7FA_0%,#FFFFFF_55%)]">
      <header className="border-b border-line bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5">
          <Logo caption="Security Platform" />
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-[13px] font-semibold text-muted sm:flex">
              <Avatar name={user.name} size="sm" />{user.name}
            </span>
            <button type="button" className="btn-ghost btn-sm" onClick={() => { logout(); navigate('/login') }}>
              <LogOut size={15} aria-hidden />Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-12">
        {/* Stepper */}
        <ol className="flex items-center gap-2" aria-label="Setup steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-[11.5px] font-bold transition',
                i < step ? 'bg-teal text-white' : i === step ? 'bg-navy text-white ring-4 ring-navy/10' : 'border border-line bg-white text-muted')}>
                {i < step ? <Check size={14} aria-hidden /> : i + 1}
              </span>
              <span className={cx('text-[12.5px] font-semibold', i === step ? 'text-navy' : 'text-muted')}>{label}</span>
              {i < STEPS.length - 1 && <span className={cx('h-px flex-1', i < step ? 'bg-teal/50' : 'bg-line')} aria-hidden />}
            </li>
          ))}
        </ol>

        <form onSubmit={submit} className="card mt-6 p-6 sm:p-8">
          {step === 0 && (
            <>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal"><Building2 size={19} aria-hidden /></span>
                <div>
                  <h1 className="text-[22px] font-extrabold leading-tight">Tell us about your organization</h1>
                  <p className="mt-1.5 text-sm leading-6 text-muted">This information appears on your security reports and invoices. You can change it later in Settings.</p>
                </div>
              </div>
              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <Field label="Organization name" htmlFor="ob-name" error={errors.name} required className="sm:col-span-2">
                  <input id="ob-name" className="field" placeholder="e.g. Abyssinia Grand Hotel" value={form.name} aria-invalid={!!errors.name}
                    onChange={(e) => set('name', e.target.value)} />
                </Field>
                <Field label="Industry" htmlFor="ob-industry" error={errors.industry} required>
                  <select id="ob-industry" className="field" value={form.industry} aria-invalid={!!errors.industry} onChange={(e) => set('industry', e.target.value)}>
                    <option value="">Choose an industry</option>
                    {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </Field>
                <Field label="Location" htmlFor="ob-location" error={errors.location} required>
                  <input id="ob-location" className="field" value={form.location} aria-invalid={!!errors.location} onChange={(e) => set('location', e.target.value)} />
                </Field>
                <Field label="Website" htmlFor="ob-website" hint="Optional. You will register it as an asset later.">
                  <input id="ob-website" className="field" placeholder="www.example.com" value={form.website} onChange={(e) => set('website', e.target.value)} />
                </Field>
                <Field label="Address" htmlFor="ob-address">
                  <input id="ob-address" className="field" placeholder="Street, sub-city, city" value={form.address} onChange={(e) => set('address', e.target.value)} />
                </Field>
                <Field label="Primary security contact" htmlFor="ob-contact" error={errors.contactName} required>
                  <input id="ob-contact" className="field" value={form.contactName} aria-invalid={!!errors.contactName} onChange={(e) => set('contactName', e.target.value)} />
                </Field>
                <Field label="Contact phone" htmlFor="ob-phone" hint="Optional. Used for urgent security calls.">
                  <input id="ob-phone" type="tel" className="field" placeholder="+251 …" value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
                </Field>
                <Field label="Short description" htmlFor="ob-desc" hint="Optional. One line about what your organization does." className="sm:col-span-2">
                  <textarea id="ob-desc" rows={2} className="field" value={form.description} onChange={(e) => set('description', e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal"><ShieldCheck size={19} aria-hidden /></span>
                <div>
                  <h1 className="text-[22px] font-extrabold leading-tight">Choose a starting plan</h1>
                  <p className="mt-1.5 text-sm leading-6 text-muted">Your workspace starts as a 14-day trial. Final coverage and price are confirmed in your quote.</p>
                </div>
              </div>
              <div className="mt-7 grid gap-4 md:grid-cols-3" role="radiogroup" aria-label="Plan">
                {PLANS.map((p) => {
                  const active = form.plan === p.id
                  return (
                    <button key={p.id} type="button" role="radio" aria-checked={active} onClick={() => set('plan', p.id)}
                      className={cx('relative flex cursor-pointer flex-col rounded-2xl border p-5 text-left transition',
                        active ? 'border-teal bg-teal-100/40 shadow-lg shadow-teal/10 ring-1 ring-teal' : 'border-line bg-white hover:border-teal/50')}>
                      <span className={cx('absolute right-4 top-4 grid size-5 place-items-center rounded-full border', active ? 'border-teal bg-teal text-white' : 'border-[#C3D2DE] bg-white')}>
                        {active && <Check size={12} aria-hidden />}
                      </span>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-teal">{p.featured ? 'Most popular' : 'Plan'}</p>
                      <p className="mt-1 text-lg font-extrabold text-navy">{p.id}</p>
                      <p className="mt-1.5 text-xs leading-5 text-muted">{p.tagline}</p>
                      <p className="mt-4 text-sm font-bold text-navy">Contact us for pricing</p>
                      <ul className="mt-4 space-y-2 border-t border-line pt-4">
                        {p.features.map((f) => (
                          <li key={f} className="flex gap-2 text-xs leading-5 text-ink"><Check size={14} className="mt-0.5 shrink-0 text-teal" aria-hidden />{f}</li>
                        ))}
                      </ul>
                    </button>
                  )
                })}
              </div>
              <p className="mt-4 rounded-xl bg-soft px-4 py-3 text-xs leading-5 text-muted">
                Demonstration workspace: no payment is taken and no real subscription is created.
              </p>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal"><CircleCheck size={19} aria-hidden /></span>
                <div>
                  <h1 className="text-[22px] font-extrabold leading-tight">Review and create your workspace</h1>
                  <p className="mt-1.5 text-sm leading-6 text-muted">Check the details below, then finish setup.</p>
                </div>
              </div>
              <dl className="mt-7 grid gap-x-8 gap-y-4 rounded-2xl border border-line bg-soft/60 p-5 sm:grid-cols-2">
                {[
                  ['Organization', form.name], ['Industry', form.industry], ['Location', form.location],
                  ['Website', form.website || 'Not added'], ['Address', form.address || 'Not added'],
                  ['Primary contact', form.contactName], ['Contact phone', form.contactPhone || 'Not added'],
                  ['Email (sign-in)', user.email],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">{label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-navy">{value}</dd>
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Plan</dt>
                  <dd className="mt-1 text-sm font-semibold text-navy">{selectedPlan.id} <span className="font-medium text-muted">· {selectedPlan.assetLimit ? `up to ${selectedPlan.assetLimit} monitored assets` : 'custom coverage'} · 14-day trial</span></dd>
                </div>
              </dl>
              <div className="mt-6 rounded-2xl border border-line p-5">
                <p className="text-[13px] font-bold text-navy">What happens next</p>
                <ul className="mt-3 space-y-2.5">
                  {[
                    'You add your websites and servers in "My Assets". Each one is reviewed by OnGuard before monitoring starts.',
                    'Once approved, the OnGuard Security Platform begins simulated monitoring checks on the asset.',
                    'Findings, alerts and monthly reports appear here for your team.',
                  ].map((t, i) => (
                    <li key={t} className="flex gap-3 text-[13px] leading-5 text-ink">
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-navy text-[10px] font-bold text-white">{i + 1}</span>{t}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
            {step > 0 ? (
              <button key="ob-back" type="button" className="btn-outline" onClick={() => setStep((s) => s - 1)}><ArrowLeft size={16} aria-hidden />Back</button>
            ) : <span key="ob-back-empty" />}
            {step < 2 ? (
              <button key="ob-continue" type="button" className="btn-primary" onClick={next}>Continue<ArrowRight size={16} aria-hidden /></button>
            ) : (
              <button key="ob-create" type="submit" className="btn-primary"><CircleCheck size={16} aria-hidden />Create organization</button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
