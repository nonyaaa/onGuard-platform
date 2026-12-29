import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LoaderCircle, Mail } from 'lucide-react'
import AuthShell from './AuthShell'
import { Field } from '../../components/ui'

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export default function Forgot() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Enter the email address you use to sign in.')
      return
    }
    setError('')
    setBusy(true)
    await wait(650)
    setBusy(false)
    setSent(true)
  }

  return (
    <AuthShell>
      {sent ? (
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-100 text-teal"><Mail size={24} aria-hidden /></span>
          <h1 className="mt-5 text-[28px] font-extrabold leading-tight">Check your inbox</h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            If an account exists for <span className="font-semibold text-navy">{email.trim()}</span>, a password reset link would be sent there.
          </p>
          <div className="mt-5 rounded-xl border border-line bg-soft px-4 py-3 text-left text-xs leading-5 text-muted">
            <strong className="font-bold text-ink">Demo note:</strong> no email is sent and no password is changed. Sign-in is simulated in this prototype.
          </div>
          <Link to="/login" className="btn-primary mt-6 w-full !py-3"><ArrowLeft size={16} aria-hidden />Back to sign in</Link>
        </div>
      ) : (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Account help</p>
          <h1 className="mt-2 text-[30px] font-extrabold leading-tight">Forgot your password?</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Enter your email address and we will show you the next step.</p>
          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <Field label="Email address" htmlFor="email" error={error} required>
              <input id="email" type="email" autoComplete="email" className="field" placeholder="name@company.com"
                value={email} aria-invalid={!!error}
                onChange={(e) => { setEmail(e.target.value); setError('') }} />
            </Field>
            <button type="submit" className="btn-primary w-full !py-3" disabled={busy}>
              {busy ? <><LoaderCircle size={17} className="animate-spin" aria-hidden />Checking…</> : <>Send reset link<ArrowRight size={16} aria-hidden /></>}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            Remembered it? <Link to="/login" className="font-bold text-teal hover:text-teal-600">Back to sign in</Link>
          </p>
        </div>
      )}
    </AuthShell>
  )
}
