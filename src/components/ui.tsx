import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Info, X, type LucideIcon } from 'lucide-react'
import type { Severity } from '../types'
import { SEVERITY } from '../utils/security'
import { cx, initials } from '../utils/format'

/* ------------------------------------------------------------------ */
/* Brand                                                               */
/* ------------------------------------------------------------------ */

export function LogoMark({ size = 36, inverse = false }: { size?: number; inverse?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d="M20 2 35 8v11c0 10-6.5 16-15 19C11.5 35 5 29 5 19V8z" fill={inverse ? '#fff' : '#102C43'} />
      <circle cx="20" cy="19" r="8" fill="none" stroke={inverse ? '#102C43' : '#fff'} strokeWidth="3" />
      <circle cx="20" cy="19" r="3" fill="#087E8B" />
    </svg>
  )
}

export function Logo({ inverse = false, caption = 'Security Platform' }: { inverse?: boolean; caption?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark inverse={inverse} />
      <span className="leading-none">
        <span className={cx('block text-[19px] font-extrabold tracking-tight', inverse ? 'text-white' : 'text-navy')}>OnGuard</span>
        <span className={cx('mt-1 block text-[10px] font-bold uppercase tracking-[0.16em]', inverse ? 'text-[#8FB0C7]' : 'text-muted')}>{caption}</span>
      </span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Small atoms                                                         */
/* ------------------------------------------------------------------ */

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const meta = SEVERITY[severity]
  return (
    <span className={cx('chip', meta.bg, meta.text, className)}>
      <span className={cx('size-1.5 rounded-full', meta.dot)} aria-hidden />
      {meta.label}
    </span>
  )
}

export function StatusPill({ label, cls, dot = false }: { label: string; cls: string; dot?: boolean }) {
  return (
    <span className={cx('chip', cls)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {label}
    </span>
  )
}

const AVATAR_TONES = [
  'bg-[#DCEBF3] text-[#1C4C6E]', 'bg-[#DDF3F5] text-[#075E68]', 'bg-[#EAE6F7] text-[#4A3A8A]',
  'bg-[#FBEBDD] text-[#8A4A12]', 'bg-[#F6E0E6] text-[#8A2540]',
]

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const tone = AVATAR_TONES[(name.charCodeAt(0) + name.length) % AVATAR_TONES.length]
  const dims = size === 'sm' ? 'size-7 text-[10px]' : size === 'lg' ? 'size-11 text-sm' : 'size-9 text-xs'
  return (
    <span className={cx('grid shrink-0 place-items-center rounded-full font-bold', dims, tone, className)} aria-hidden>
      {initials(name)}
    </span>
  )
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-teal' : 'bg-[#C5D3DE]')}>
      <span className={cx('inline-block size-[18px] rounded-full bg-white shadow-sm transition-transform duration-200', checked ? 'translate-x-[23px]' : 'translate-x-[3px]')} />
    </button>
  )
}

export interface SegOption<T extends string> { value: T; label: string }

export function Segmented<T extends string>({ options, value, onChange, ariaLabel, className }: {
  options: SegOption<T>[]; value: T; onChange: (v: T) => void; ariaLabel: string; className?: string
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cx('inline-flex flex-wrap rounded-[10px] border border-line bg-soft p-1', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx('cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition',
            value === o.value ? 'bg-white text-navy shadow-sm' : 'text-muted hover:text-navy')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Form helpers                                                        */
/* ------------------------------------------------------------------ */

export function Field({ label, htmlFor, error, hint, required, children, className }: {
  label: string; htmlFor: string; error?: string; hint?: string; required?: boolean; children: ReactNode; className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label">
        {label}{required && <span className="ml-0.5 text-crit" aria-hidden> *</span>}
      </label>
      {children}
      {hint && !error && <p id={`${htmlFor}-hint`} className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} className="mt-1.5 text-xs font-medium leading-5 text-crit">{error}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Cards and headings                                                  */
/* ------------------------------------------------------------------ */

export function PageHeader({ title, subtitle, actions, children }: { title: string; subtitle?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[26px] font-extrabold leading-tight sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

export function CardHeader({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-bold text-navy">{title}</h2>
        {hint && <p className="mt-0.5 text-xs leading-5 text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  )
}

const KPI_TONES: Record<string, string> = {
  teal: 'bg-teal-100 text-teal', navy: 'bg-[#E4EDF4] text-navy', amber: 'bg-med-soft text-med',
  red: 'bg-crit-soft text-crit', green: 'bg-[#E3F3EC] text-[#17694A]', slate: 'bg-info-soft text-info',
}

export function KpiCard({ label, value, hint, icon: Icon, tone = 'teal', to, onClick }: {
  label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon; tone?: keyof typeof KPI_TONES | string; to?: string; onClick?: () => void
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="kpi-label">{label}</p>
        <span className={cx('grid size-8 shrink-0 place-items-center rounded-[10px]', KPI_TONES[tone] ?? KPI_TONES.teal)}>
          <Icon size={16} strokeWidth={2} aria-hidden />
        </span>
      </div>
      <p className="kpi-value">{value}</p>
      {hint && <p className="mt-2 flex items-center gap-1 text-xs leading-5 text-muted">{hint}</p>}
    </>
  )
  const base = 'card block p-5 text-left transition duration-150'
  if (to) return <Link to={to} className={cx(base, 'hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-lg hover:shadow-navy/5')}>{inner}</Link>
  if (onClick) return <button type="button" onClick={onClick} className={cx(base, 'w-full cursor-pointer hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-lg hover:shadow-navy/5')}>{inner}</button>
  return <div className={base}>{inner}</div>
}

export function InfoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx('flex items-start gap-2 rounded-xl border border-line bg-soft px-3.5 py-2.5 text-xs leading-5 text-muted', className)}>
      <Info size={14} className="mt-0.5 shrink-0 text-teal" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-ink">{children}</dd>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action, compact = false }: {
  icon: LucideIcon; title: string; text: string; action?: ReactNode; compact?: boolean
}) {
  return (
    <div className={cx('flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D7E2] bg-soft/60 px-6 text-center', compact ? 'py-8' : 'py-14')}>
      <span className="grid size-12 place-items-center rounded-2xl bg-white text-teal shadow-sm"><Icon size={22} aria-hidden /></span>
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ViewAllLink({ to, children = 'View all' }: { to: string; children?: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-teal hover:text-teal-600">
      {children}<ArrowUpRight size={13} aria-hidden />
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* Score ring                                                          */
/* ------------------------------------------------------------------ */

export function ScoreRing({ score, size = 132 }: { score: number | null; size?: number }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const r = 50
  const c = 2 * Math.PI * r
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100
  const stops = score === null ? ['#CBD8E2', '#CBD8E2']
    : score >= 90 ? ['#14B8A6', '#087E8B']
      : score >= 80 ? ['#2FB6C1', '#087E8B']
        : score >= 65 ? ['#E0A82E', '#B7791F'] : ['#D9535C', '#B4232F']
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id={`g${gid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="100%" stopColor={stops[1]} />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E6EEF3" strokeWidth="9" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={`url(#g${gid})`} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22,0.8,0.3,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {score === null ? (
          <>
            <span className="font-extrabold leading-none text-navy" style={{ fontSize: Math.max(16, Math.round(size * 0.2)) }}>—</span>
            {size >= 100 && <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.12em] text-muted">No score yet</span>}
          </>
        ) : (
          <>
            <span className="tnum font-extrabold leading-none tracking-tight text-navy" style={{ fontSize: Math.max(18, Math.round(size * 0.24)) }}>{score}</span>
            {size >= 104 && <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.12em] text-muted">out of 100</span>}
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Overlays                                                            */
/* ------------------------------------------------------------------ */

function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
}

export function Modal({ open, onClose, title, subtitle, children, footer, width = 'max-w-lg' }: {
  open: boolean; onClose: () => void; title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string
}) {
  useOverlay(open, onClose)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) panel.current?.focus() }, [open])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="animate-fade absolute inset-0 bg-navy/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={cx('animate-modal relative flex max-h-[90vh] w-full flex-col rounded-2xl bg-white shadow-2xl shadow-navy/25 outline-none', width)}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-lg font-extrabold">{title}</h2>
            {subtitle && <p className="mt-1 text-[13px] leading-5 text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-muted transition hover:bg-soft hover:text-navy">
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-soft/60 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, onClose, eyebrow, title, subtitle, children, footer, width = 'max-w-lg' }: {
  open: boolean; onClose: () => void; eyebrow?: ReactNode; title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string
}) {
  useOverlay(open, onClose)
  const panel = useRef<HTMLElement>(null)
  useEffect(() => { if (open) panel.current?.focus() }, [open])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100]">
      <div className="animate-fade absolute inset-0 bg-navy/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <aside ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={cx('animate-drawer absolute right-0 top-0 flex h-full w-full flex-col bg-white shadow-2xl shadow-navy/25 outline-none', width)}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div className="min-w-0">
            {eyebrow && <div className="mb-2 flex flex-wrap items-center gap-2">{eyebrow}</div>}
            <h2 className="text-xl font-extrabold leading-snug">{title}</h2>
            {subtitle && <div className="mt-1 text-[13px] leading-5 text-muted">{subtitle}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close panel" className="rounded-lg p-1.5 text-muted transition hover:bg-soft hover:text-navy">
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center gap-2.5 border-t border-line bg-soft/60 px-6 py-4">{footer}</div>}
      </aside>
    </div>,
    document.body,
  )
}
