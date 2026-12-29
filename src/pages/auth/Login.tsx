import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, Eye, EyeOff, LoaderCircle, ShieldAlert, ShieldCheck } from 'lucide-react'
import AuthShell from './AuthShell'
import { useApp } from '../../context/AppContext'

const DEMO_PASSWORD = 'Demo123!'

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export default function Login() {
  const { login, user } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<null | 'form' | 'customer' | 'admin'>(null)

  useEffect(() => {
    if (!user) return
    navigate(user.role === 'platform_admin' ? '/admin' : user.orgId ? '/app' : '/onboarding', { replace: true })
  }, [user, navigate])

  async function signIn(emailValue: string, passwordValue: string, kind: 'form' | 'customer' | 'admin') {
    setError('')
    setBusy(kind)
    await wait(450)
    const result = login(emailValue, passwordValue)
    if (!result.ok) {
      setBusy(null)
      setError(result.error)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    void signIn(email, password, 'form')
  }

  function quick(kind: 'customer' | 'admin') {
    const value = kind === 'customer' ? 'demo@onguard.example' : 'admin@onguard.example'
    setEmail(value)
    setPassword(DEMO_PASSWORD)
    void signIn(value, DEMO_PASSWORD, kind)
  }

  return (
    <AuthShell>
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Welcome back</p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-tight">Sign in to OnGuard</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Choose a demonstration account for one-click access, or sign in with your email.</p>

        {/* Demo accounts */}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={() => quick('customer')} disabled={busy !== null}
            className="group cursor-pointer rounded-xl border border-line bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-teal/60 hover:shadow-lg hover:shadow-navy/5 disabled:cursor-wait disabled:opacity-70">
            <div className="flex items-center justify-between">
              <span className="grid size-8 place-items-center rounded-[10px] bg-teal-100 text-teal"><Building2 size={16} aria-hidden /></span>
              {busy === 'customer' ? <LoaderCircle size={15} className="animate-spin text-teal" aria-hidden /> : <ArrowRight size={15} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden />}
            </div>
            <p className="mt-2.5 text-[13px] font-bold text-navy">Hotel customer demo</p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">Abyssinia Grand Hotel</p>
            <p className="mono mt-1.5 text-[10.5px] text-teal">demo@onguard.example</p>
          </button>
          <button type="button" onClick={() => quick('admin')} disabled={busy !== null}
            className="group cursor-pointer rounded-xl border border-line bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-teal/60 hover:shadow-lg hover:shadow-navy/5 disabled:cursor-wait disabled:opacity-70">
            <div className="flex items-center justify-between">
              <span className="grid size-8 place-items-center rounded-[10px] bg-[#E4EDF4] text-navy"><ShieldCheck size={16} aria-hidden /></span>
              {busy === 'admin' ? <LoaderCircle size={15} className="animate-spin text-teal" aria-hidden /> : <ArrowRight size={15} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden />}
            </div>
            <p className="mt-2.5 text-[13px] font-bold text-navy">OnGuard analyst demo</p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">Operations portal (internal)</p>
            <p className="mono mt-1.5 text-[10.5px] text-teal">admin@onguard.example</p>
          </button>
        </div>
        <p className="mt-2 text-center text-[11.5px] text-muted">
          Password for both demo accounts: <span className="mono rounded bg-soft px-1.5 py-0.5 font-semibold text-navy">{DEMO_PASSWORD}</span>
        </p>

        <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
          <span className="h-px flex-1 bg-line" />or sign in manually<span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#F0CDD1] bg-crit-soft px-3.5 py-3 text-[13px] font-medium text-crit">
              <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden />{error}
            </div>
          )}
          <div>
            <label htmlFor="email" className="label">Email address</label>
            <input id="email" name="email" type="email" autoComplete="username" className="field" placeholder="name@company.com"
              value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="label">Password</label>
              <Link to="/forgot" className="mb-1.5 text-[12px] font-semibold text-teal hover:text-teal-600">Forgot password?</Link>
            </div>
            <div className="relative">
              <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="field pr-11" placeholder="Enter your password"
                value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-muted hover:bg-soft hover:text-navy">
                {show ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              </button>
            </div>
          </div>
          <button type="submit" className="btn-primary w-full !py-3" disabled={busy !== null}>
            {busy === 'form' ? <><LoaderCircle size={17} className="animate-spin" aria-hidden />Signing in…</> : <>Sign in<ArrowRight size={16} aria-hidden /></>}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          New to OnGuard? <Link to="/register" className="font-bold text-teal hover:text-teal-600">Create an account</Link>
        </p>
      </div>
    </AuthShell>
  )
}
