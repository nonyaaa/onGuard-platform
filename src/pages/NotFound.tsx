import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function NotFound() {
  const { user } = useApp()
  const home = !user ? '/login' : user.role === 'platform_admin' ? '/admin' : user.orgId ? '/app' : '/onboarding'
  return (
    <div className="grid min-h-screen place-items-center bg-soft px-5">
      <div className="card w-full max-w-md p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-teal-100 text-teal"><Compass size={22} aria-hidden /></span>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-teal">404</p>
        <h1 className="mt-1.5 text-2xl font-extrabold">This page does not exist</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Check the address, or go back to your workspace.</p>
        <Link to={home} className="btn-primary mt-6">Back to {user ? 'workspace' : 'sign in'}</Link>
      </div>
    </div>
  )
}
