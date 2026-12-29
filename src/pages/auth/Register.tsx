import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CircleCheck, LoaderCircle, ShieldAlert } from 'lucide-react'
import AuthShell from './AuthShell'
import { useApp } from '../../context/AppContext'
import { Field } from '../../components/ui'

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export default function Register() {
  const { register, user } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) navigate(user.role === 'platform_admin' ? '/admin' : user.orgId ? '/app' : '/onboarding', { replace: true })
  }, [user, navigate])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (name.trim().length < 2) found.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) found.email = 'Enter a work email like name@company.com.'
    if (password.length < 10) found.password = 'Use at least 10 characters.'
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) found.password = 'Include at least one letter and one number.'
    if (confirm !== password) found.confirm = 'Passwords do not match.'
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length) return
    setBusy(true)
    await wait(500)
    const res = register({ name, email, password })
    if (!res.ok) {
      setBusy(false)
      setFormError(res.error)
      return
    }
    navigate('/onboarding', { replace: true })
  }

  return (
    <AuthShell>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Get started</p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-tight">Create your account</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Start a demonstration workspace. In the next step you will set up your organization and choose a plan.</p>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          {formError && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#F0CDD1] bg-crit-soft px-3.5 py-3 text-[13px] font-medium text-crit">
              <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden />{formError}
            </div>
          )}
          <Field label="Full name" htmlFor="name" error={errors.name} required>
            <input id="name" className="field" autoComplete="name" value={name} aria-invalid={!!errors.name}
              onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: '' })) }} />
          </Field>
          <Field label="Work email" htmlFor="email" error={errors.email} required>
            <input id="email" type="email" className="field" autoComplete="email" placeholder="name@company.com" value={email} aria-invalid={!!errors.email}
              onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: '' })) }} />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password} hint="At least 10 characters, with one letter and one number." required>
            <input id="password" type="password" className="field" autoComplete="new-password" value={password} aria-invalid={!!errors.password}
              onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: '' })) }} />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" error={errors.confirm} required>
            <input id="confirm" type="password" className="field" autoComplete="new-password" value={confirm} aria-invalid={!!errors.confirm}
              onChange={(e) => { setConfirm(e.target.value); setErrors((x) => ({ ...x, confirm: '' })) }} />
          </Field>
          <button type="submit" className="btn-primary w-full !py-3" disabled={busy}>
            {busy ? <><LoaderCircle size={17} className="animate-spin" aria-hidden />Creating account…</> : <>Continue to organization setup<ArrowRight size={16} aria-hidden /></>}
          </button>
        </form>

        <div className="mt-5 flex items-start gap-2 rounded-xl bg-soft px-3.5 py-3 text-xs leading-5 text-muted">
          <CircleCheck size={14} className="mt-0.5 shrink-0 text-teal" aria-hidden />
          Demonstration sign-up stores the account in this browser only. Do not use a real password.
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account? <Link to="/login" className="font-bold text-teal hover:text-teal-600">Sign in</Link>
        </p>
      </div>
    </AuthShell>
  )
}
