import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, Bell, BellRing, Bug, Building2, ChevronDown, CreditCard, FileText, LayoutDashboard, LifeBuoy, LogOut,
  Menu, Radar, RefreshCw, Server, Settings, ShieldAlert, ShieldCheck, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { ROLE_LABEL, SEVERITY } from '../../utils/security'
import { cx, timeAgo } from '../../utils/format'
import { Avatar, Logo, Modal } from '../ui'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
  badge?: number
  badgeTone?: 'alert' | 'soft'
}

interface NavGroup { title: string; items: NavItem[] }

export function useCustomerNav(): NavGroup[] {
  const { db, org } = useApp()
  return useMemo(() => {
    const orgAlerts = db.alerts.filter((a) => a.orgId === org?.id)
    const newAlerts = orgAlerts.filter((a) => a.status === 'new').length
    const openInc = db.incidents.filter((i) => i.orgId === org?.id && i.status !== 'resolved' && i.status !== 'closed').length
    const pendingAssets = db.assets.filter((a) => a.orgId === org?.id && a.status === 'pending').length
    return [
      {
        title: 'Monitor',
        items: [
          { label: 'Overview', to: '/app', icon: LayoutDashboard, end: true },
          { label: 'My Assets', to: '/app/assets', icon: Server, badge: pendingAssets || undefined, badgeTone: 'soft' },
          { label: 'Monitoring', to: '/app/monitoring', icon: Radar },
          { label: 'Vulnerabilities', to: '/app/vulnerabilities', icon: Bug },
          { label: 'Threat Alerts', to: '/app/alerts', icon: Bell, badge: newAlerts || undefined, badgeTone: 'alert' },
        ],
      },
      {
        title: 'Manage',
        items: [
          { label: 'Security Reports', to: '/app/reports', icon: FileText },
          { label: 'Incidents', to: '/app/incidents', icon: LifeBuoy, badge: openInc || undefined, badgeTone: 'soft' },
          { label: 'Notifications', to: '/app/notifications', icon: BellRing },
          { label: 'Subscription', to: '/app/subscription', icon: CreditCard },
          { label: 'Settings', to: '/app/settings', icon: Settings },
        ],
      },
    ]
  }, [db, org])
}

export function useAdminNav(): NavGroup[] {
  const { db } = useApp()
  return useMemo(() => {
    const pendingAssets = db.assets.filter((a) => a.status === 'pending').length
    const openInc = db.incidents.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length
    const newEvents = db.alerts.filter((a) => a.status === 'new').length
    return [
      {
        title: 'Operations',
        items: [
          { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
          { label: 'Organizations', to: '/admin/organizations', icon: Building2 },
          { label: 'Asset Oversight', to: '/admin/assets', icon: Server, badge: pendingAssets || undefined, badgeTone: 'alert' },
          { label: 'Security Events', to: '/admin/events', icon: Activity, badge: newEvents || undefined, badgeTone: 'soft' },
          { label: 'Vulnerabilities', to: '/admin/vulnerabilities', icon: Bug },
          { label: 'Incident Response', to: '/admin/incidents', icon: LifeBuoy, badge: openInc || undefined, badgeTone: 'soft' },
        ],
      },
      {
        title: 'Customers',
        items: [
          { label: 'Reports', to: '/admin/reports', icon: FileText },
          { label: 'Subscriptions', to: '/admin/subscriptions', icon: CreditCard },
        ],
      },
    ]
  }, [db])
}

function useClickOutside(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onOutside() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onOutside() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [onOutside])
  return ref
}

function Shell({ portal }: { portal: 'customer' | 'admin' }) {
  const { db, user, org, logout, resetDemo, toast } = useApp()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const groups = portal === 'customer' ? useCustomerNav() : useAdminNav()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const bellRef = useClickOutside(() => setBellOpen(false))
  const userRef = useClickOutside(() => setUserOpen(false))

  useEffect(() => { setMobileOpen(false); setBellOpen(false); setUserOpen(false) }, [pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const flat = groups.flatMap((g) => g.items)
  const current = flat.find((n) => (n.end ? pathname === n.to : pathname === n.to || pathname.startsWith(`${n.to}/`))) ?? flat[0]

  const scopedAlerts = db.alerts.filter((a) => (portal === 'customer' ? a.orgId === org?.id : true))
  const bellAlerts = [...scopedAlerts]
    .filter((a) => a.status !== 'closed')
    .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
    .slice(0, 4)

  function signOut() {
    logout()
    navigate('/login')
  }

  function doReset() {
    resetDemo()
    setResetOpen(false)
    navigate('/login')
    toast('Demo data was restored to its original state.', 'info')
  }

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden bg-[linear-gradient(180deg,#102C43_0%,#0C2337_58%,#0A1E30_100%)] text-white">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#087E8B]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-[#1D5E86]/25 blur-3xl" />
      <div className="relative flex items-center justify-between px-6 pb-5 pt-6">
        <Link to={portal === 'admin' ? '/admin' : '/app'} aria-label="OnGuard home">
          <Logo inverse caption={portal === 'admin' ? 'Operations Portal' : 'Security Platform'} />
        </Link>
        <button type="button" className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="relative px-4">
        {portal === 'customer' && org ? (
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#087E8B]/30 text-[#8FD8DF]"><Building2 size={17} aria-hidden /></span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-white">{org.name}</p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#8FB0C7]">{org.plan} · {org.industry}</p>
            </div>
          </div>
        ) : portal === 'admin' ? (
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#087E8B]/30 text-[#8FD8DF]"><ShieldCheck size={17} aria-hidden /></span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-white">OnGuard Operations</p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#8FB0C7]">Internal analyst workspace</p>
            </div>
          </div>
        ) : null}
      </div>

      <nav aria-label={portal === 'admin' ? 'Operations navigation' : 'Portal navigation'} className="relative mt-5 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#6F8CA4]">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end}
                    className={({ isActive }) => cx(
                      'group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13.5px] font-medium transition duration-150',
                      isActive ? 'bg-white/[0.1] text-white' : 'text-[#A9C0D3] hover:bg-white/[0.05] hover:text-white',
                    )}>
                    {({ isActive }) => (
                      <>
                        {isActive && <span aria-hidden className="absolute -left-4 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#4FB8C3]" />}
                        <item.icon size={18} strokeWidth={1.9} aria-hidden className={cx('shrink-0 transition', isActive ? 'text-[#6ECBD4]' : 'text-[#7E9BB2] group-hover:text-[#B9D0E0]')} />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge !== undefined && (
                          <span className={cx('tnum rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none',
                            item.badgeTone === 'alert' ? 'bg-[#C43A45] text-white' : 'bg-white/10 text-[#C5D8E6]')}>
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative px-4 pb-4">
        <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3.5">
          <p className="flex items-center gap-2 text-[11.5px] font-bold text-white">
            <span className="pulse-dot size-1.5 rounded-full bg-[#4FB8C3]" aria-hidden />
            Demonstration environment
          </p>
          <p className="mt-1.5 text-[11px] leading-[1.6] text-[#8FB0C7]">
            Every asset, finding, alert and metric here is simulated sample data. No live scanning takes place.
          </p>
        </div>
        <p className="mt-3 px-1 text-[10.5px] font-medium text-[#5E7B93]">OnGuard Security Platform · Prototype build</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-soft">
      <a href="#portal-main" className="sr-only z-[130] rounded bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">{sidebar}</aside>

      {/* Mobile sidebar */}
      {mobileOpen && <div className="animate-fade fixed inset-0 z-40 bg-navy/50 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />}
      <aside className={cx('fixed inset-y-0 left-0 z-50 w-[280px] max-w-[86vw] transition-transform duration-200 lg:hidden', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
        {sidebar}
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu"
              className="rounded-lg border border-line p-2 text-navy transition hover:bg-soft lg:hidden">
              <Menu size={18} aria-hidden />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-navy">{current?.label ?? 'Overview'}</p>
              <p className="hidden truncate text-[11.5px] font-medium text-muted sm:block">
                {portal === 'admin' ? 'OnGuard Operations · internal use' : org?.name ?? 'Customer portal'}
              </p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-soft px-2.5 py-1 text-[11px] font-bold text-muted md:inline-flex">
              <span className="size-1.5 rounded-full bg-teal" aria-hidden />Simulated data
            </span>

            <div className="relative" ref={bellRef}>
              <button type="button" onClick={() => setBellOpen((v) => !v)} aria-label="Security notifications" aria-expanded={bellOpen}
                className="relative rounded-[10px] border border-line bg-white p-2.5 text-navy transition hover:border-teal/50 hover:text-teal">
                <Bell size={17} aria-hidden />
                {scopedAlerts.some((a) => a.status === 'new') && <span className="absolute right-2 top-2 size-2 rounded-full bg-crit ring-2 ring-white" aria-hidden />}
              </button>
              {bellOpen && (
                <div className="animate-rise absolute right-0 top-[calc(100%+8px)] w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl shadow-navy/15">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <p className="text-[13px] font-bold text-navy">Security alerts</p>
                    <span className="text-[11px] font-semibold text-muted">{scopedAlerts.filter((a) => a.status === 'new').length} new</span>
                  </div>
                  {bellAlerts.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-muted">No active alerts. Everything is quiet.</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {bellAlerts.map((a) => (
                        <li key={a.id}>
                          <Link to={portal === 'admin' ? '/admin/events' : '/app/alerts'} onClick={() => setBellOpen(false)} className="flex gap-3 px-4 py-3 transition hover:bg-soft">
                            <span className={cx('mt-1 size-2 shrink-0 rounded-full', SEVERITY[a.severity].dot)} aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[12.5px] font-semibold text-navy">{a.title}</span>
                              <span className="mt-0.5 block text-[11px] text-muted">
                                {a.status === 'new' ? 'New' : a.status === 'acknowledged' ? 'Acknowledged' : 'Under investigation'} · {timeAgo(a.detectedAt)}
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="border-t border-line bg-soft/60 px-4 py-2.5">
                    <Link to={portal === 'admin' ? '/admin/events' : '/app/alerts'} onClick={() => setBellOpen(false)} className="text-[12px] font-bold text-teal hover:text-teal-600">
                      View all {portal === 'admin' ? 'security events' : 'alerts'}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="relative" ref={userRef}>
              <button type="button" onClick={() => setUserOpen((v) => !v)} aria-expanded={userOpen} aria-label="Account menu"
                className="flex items-center gap-2.5 rounded-[10px] border border-line bg-white py-1.5 pl-1.5 pr-2.5 transition hover:border-teal/50">
                <Avatar name={user?.name ?? 'Guest'} size="sm" />
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[120px] truncate text-[12.5px] font-bold leading-tight text-navy">{user?.name}</span>
                  <span className="block text-[10.5px] font-medium leading-tight text-muted">{user ? ROLE_LABEL[user.role].replace('Organization ', '') : ''}</span>
                </span>
                <ChevronDown size={14} className="text-muted" aria-hidden />
              </button>
              {userOpen && (
                <div className="animate-rise absolute right-0 top-[calc(100%+8px)] w-64 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl shadow-navy/15">
                  <div className="border-b border-line px-4 py-3">
                    <p className="text-[13px] font-bold text-navy">{user?.name}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted">{user?.email}</p>
                    <p className="mt-2 inline-flex rounded-full bg-soft px-2 py-0.5 text-[10.5px] font-bold text-muted">{user ? ROLE_LABEL[user.role] : ''}</p>
                  </div>
                  <div className="p-1.5">
                    {portal === 'customer' && (
                      <>
                        <Link to="/app/settings" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-navy hover:bg-soft">
                          <Settings size={15} aria-hidden />Organization settings
                        </Link>
                        <Link to="/app/notifications" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-navy hover:bg-soft">
                          <BellRing size={15} aria-hidden />Notification settings
                        </Link>
                      </>
                    )}
                    <button type="button" onClick={() => { setUserOpen(false); setResetOpen(true) }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-navy hover:bg-soft">
                      <RefreshCw size={15} aria-hidden />Reset demo data
                    </button>
                    <button type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-crit hover:bg-crit-soft">
                      <LogOut size={15} aria-hidden />Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="portal-main" tabIndex={-1} className="mx-auto w-full max-w-[1320px] px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset demonstration data?"
        subtitle="This restores the original sample organizations, assets, findings and settings stored in this browser. It signs you out." width="max-w-md"
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setResetOpen(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={doReset}>Reset demo data</button>
          </>
        }>
        <div className="flex items-start gap-3 rounded-xl bg-soft p-4 text-sm leading-6 text-ink">
          <ShieldAlert size={18} className="mt-0.5 shrink-0 text-med" aria-hidden />
          <p>Anything you changed during the demo — added assets, acknowledged alerts, new incidents — will be removed.</p>
        </div>
      </Modal>
    </div>
  )
}

export function CustomerLayout() {
  return <Shell portal="customer" />
}

export function AdminLayout() {
  return <Shell portal="admin" />
}
