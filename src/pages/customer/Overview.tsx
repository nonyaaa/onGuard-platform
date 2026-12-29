import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Bell, Bug, CircleCheck, Clock, FileText, LifeBuoy, LockKeyhole, Plus, Radar, Server, ShieldAlert,
  ShieldCheck, Sparkles, TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { ActivityChart } from '../../components/charts'
import { Avatar, CardHeader, EmptyState, InfoNote, PageHeader, ScoreRing, SeverityBadge, StatusPill, ViewAllLink } from '../../components/ui'
import {
  activitySeries, ASSET_HEALTH, assetName, buildEvents, orgScore, priorityRecommendations, SEVERITY,
} from '../../utils/security'
import { cx, fmtDate, greeting, timeAgo } from '../../utils/format'
import { ASSET_ICON } from '../../utils/icons'
import type { Asset, SecurityEvent } from '../../types'

const EVENT_STYLE: Record<SecurityEvent['type'], [LucideIcon, string]> = {
  Alert: [Bell, 'bg-crit-soft text-crit'],
  Finding: [Bug, 'bg-med-soft text-med'],
  Incident: [LifeBuoy, 'bg-[#E4EDF4] text-navy'],
  Monitoring: [Radar, 'bg-low-soft text-low'],
}

function StatusTile({ label, icon: Icon, tone, value, hint, to }: {
  label: string; icon: LucideIcon; tone: string; value: ReactNode; hint?: string; to?: string
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-muted">{label}</p>
        <span className={cx('grid size-7 place-items-center rounded-lg', tone)}><Icon size={14} aria-hidden /></span>
      </div>
      <div className="mt-3">{value}</div>
      {hint && <p className="mt-1.5 text-[11.5px] leading-4 text-muted">{hint}</p>}
    </>
  )
  return to
    ? <Link to={to} className="rounded-xl border border-line/80 bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md hover:shadow-navy/5">{body}</Link>
    : <div className="rounded-xl border border-line/80 bg-white p-3.5">{body}</div>
}

function AssetRow({ asset }: { asset: Asset }) {
  const Icon = ASSET_ICON[asset.type]
  const health = ASSET_HEALTH[asset.health]
  return (
    <li className="flex items-center gap-3 py-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-soft text-navy"><Icon size={17} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-bold text-navy">{asset.name}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-muted">
          {asset.type} · {asset.uptime30 !== null ? `${asset.uptime30.toFixed(2)}% uptime` : 'Not checked yet'} · {asset.lastChecked ? timeAgo(asset.lastChecked) : '—'}
        </p>
      </div>
      <StatusPill label={health.label} cls={health.cls} />
    </li>
  )
}

export default function Overview() {
  const { db, org, user } = useApp()
  if (!org || !user) return null

  const score = orgScore(db, org.id)
  const assets = db.assets.filter((a) => a.orgId === org.id)
  const monitored = assets.filter((a) => a.status === 'monitored')
  const pending = assets.filter((a) => a.status === 'pending')
  const alerts = db.alerts.filter((a) => a.orgId === org.id)
  const active = alerts.filter((a) => a.status === 'new' || a.status === 'acknowledged' || a.status === 'investigating')
  const newAlerts = alerts.filter((a) => a.status === 'new').length
  const incidents = db.incidents.filter((i) => i.orgId === org.id)
  const resolvedIncidents = incidents.filter((i) => i.status === 'resolved' || i.status === 'closed').length
  const events = buildEvents(db).filter((e) => e.orgId === org.id && e.type !== 'Monitoring').slice(0, 6)
  const recs = priorityRecommendations(db, org.id, 4)
  const series = activitySeries(`${org.id}-overview`, 7)
  const weekEvents = series.reduce((s, p) => s + p.events, 0)
  const weekAlerts = series.reduce((s, p) => s + p.alerts, 0)
  const standingTone = score.standingTone === 'good' ? 'bg-[#E3F3EC] text-[#17694A]' : score.standingTone === 'warn' ? 'bg-med-soft text-med' : score.standingTone === 'bad' ? 'bg-crit-soft text-crit' : 'bg-info-soft text-info'
  const nextRenewal = fmtDate(org.renewalAt)

  /* --------------------------- New workspace state --------------------------- */
  if (monitored.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`}
          subtitle={<>Welcome to the OnGuard Security Platform. Your workspace for <strong className="font-semibold text-ink">{org.name}</strong> is ready. All data in this prototype is simulated.</>} />
        <div className="card overflow-hidden">
          <div className="relative overflow-hidden border-b border-line bg-[linear-gradient(125deg,#102C43,#12405A_60%,#0E4E5C)] px-6 py-7 text-white sm:px-8">
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-[#2FB6C1]/25 blur-3xl" />
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8FD8DF]">Getting started</p>
            <h2 className="mt-2 text-2xl font-extrabold !text-white">Let&apos;s get your first asset monitored</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#C4DAE9]">Three short steps. Add what you want protected, and our team takes it from there.</p>
          </div>
          <ol className="divide-y divide-line">
            <li className="flex flex-wrap items-center gap-4 px-6 py-5 sm:px-8">
              <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', assets.length ? 'bg-[#E3F3EC] text-[#17694A]' : 'bg-teal-100 text-teal')}>
                {assets.length ? <CircleCheck size={19} aria-hidden /> : <Plus size={19} aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-navy">1. Register your digital assets</p>
                <p className="mt-0.5 text-[13px] leading-5 text-muted">Websites, servers, APIs or mail servers — with written confirmation that you are authorized to monitor them.</p>
              </div>
              <Link to="/app/assets" className={assets.length ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}>{assets.length ? 'Open My Assets' : 'Add your first asset'}<ArrowRight size={14} aria-hidden /></Link>
            </li>
            <li className="flex flex-wrap items-center gap-4 px-6 py-5 sm:px-8">
              <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', pending.length ? 'bg-med-soft text-med' : 'bg-soft text-muted')}><ShieldCheck size={19} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-navy">2. OnGuard reviews each registration</p>
                <p className="mt-0.5 text-[13px] leading-5 text-muted">An analyst confirms ownership and authorization before any monitoring starts. In this prototype, an analyst approves registrations from the operations portal.</p>
              </div>
              {pending.length > 0 ? <StatusPill label={`${pending.length} waiting for review`} cls="bg-med-soft text-med" dot /> : <StatusPill label="Nothing submitted yet" cls="bg-info-soft text-info" />}
            </li>
            <li className="flex flex-wrap items-center gap-4 px-6 py-5 sm:px-8">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-soft text-[#7B8FA2]"><Radar size={19} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-muted">3. Monitoring begins</p>
                <p className="mt-0.5 text-[13px] leading-5 text-muted">Your security score, activity charts, findings and alerts appear here once an asset is approved.</p>
              </div>
              <StatusPill label="Not started" cls="bg-info-soft text-info" />
            </li>
          </ol>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            [LockKeyhole, 'Your data stays yours', 'Each organization sees only its own assets, findings and incidents.'],
            [FileText, 'Reports for decision-makers', 'Monthly reports explain risk and next steps in plain language.'],
            [Bell, 'Alerts where you look', 'Email, Telegram and SMS channels can be switched on in Notifications.'],
          ].map(([Icon, title, text]) => {
            const I = Icon as LucideIcon
            return (
              <div key={title as string} className="card-pad">
                <span className="grid size-9 place-items-center rounded-[10px] bg-teal-100 text-teal"><I size={17} aria-hidden /></span>
                <h3 className="mt-4 text-[15px] font-bold">{title as string}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted">{text as string}</p>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        subtitle={<>Here is the security posture of <strong className="font-semibold text-ink">{org.name}</strong>. All findings, alerts and metrics are simulated demonstration data.</>}
        actions={
          <>
            <Link to="/app/reports" className="btn-outline"><FileText size={16} aria-hidden />Latest report</Link>
            <Link to="/app/assets" className="btn-primary"><Plus size={16} aria-hidden />Add asset</Link>
          </>
        }
      />

      {/* Row A — score and status */}
      <div className="grid grid-cols-12 gap-5">
        <section aria-labelledby="posture-h" className="card relative col-span-12 overflow-hidden p-5 sm:p-6 xl:col-span-4">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_100%_at_100%_0%,#E4F4F5_0%,rgba(255,255,255,0)_58%)]" />
          <div className="relative">
            <CardHeader title="Security posture" hint="Illustrative score for this demonstration" action={<span className="chip bg-soft text-muted">Simulated</span>} />
            <div className="mt-5 flex items-center gap-5">
              <ScoreRing score={score.score} size={136} />
              <div className="min-w-0">
                <StatusPill label={score.standing} cls={standingTone} dot />
                <p className="mt-2.5 text-[26px] font-extrabold leading-none tracking-tight text-navy">{score.grade}</p>
                <p className="mt-2 text-[12.5px] leading-5 text-muted">
                  Based on {score.openVulns} open finding{score.openVulns === 1 ? '' : 's'}, {active.length} active alert{active.length === 1 ? '' : 's'} and the health of {monitored.length} asset{monitored.length === 1 ? '' : 's'}.
                </p>
              </div>
            </div>
            <dl className="mt-5 space-y-2.5 border-t border-line pt-4">
              {score.factors.map((f) => (
                <div key={f.label}>
                  <div className="flex items-center justify-between gap-3 text-[12px]">
                    <dt className="font-semibold text-ink">{f.label}</dt>
                    <dd className="tnum font-bold text-navy">{f.penalty > 0 ? `−${f.penalty}` : '0'}<span className="ml-1 font-medium text-muted">pts</span></dd>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E9F0F4]">
                    <div className="h-full rounded-full bg-[linear-gradient(90deg,#3BA7B3,#087E8B)]" style={{ width: `${Math.min(100, (f.penalty / f.max) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </dl>
            <InfoNote className="mt-4 !bg-white/70">The score is derived from simulated findings in this demo. It is not a certified assessment.</InfoNote>
          </div>
        </section>

        <section aria-labelledby="status-h" className="col-span-12 xl:col-span-8">
          <div className="card flex h-full flex-col p-5 sm:p-6">
            <CardHeader title="Security status" hint="Live summary across your registered digital assets" action={<span className="hidden text-[11.5px] font-semibold text-muted sm:block">Professional plan · renews {nextRenewal}</span>} />
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
              <StatusTile label="Overall status" icon={ShieldCheck} tone={standingTone} to="/app/vulnerabilities"
                value={<StatusPill label={score.standing} cls={standingTone} dot />}
                hint={score.criticalOpen > 0 ? `${score.criticalOpen} critical finding needs attention` : 'No critical findings open'} />
              <StatusTile label="Monitored assets" icon={Server} tone="bg-[#E4EDF4] text-navy" to="/app/assets"
                value={<p className="tnum text-[26px] font-extrabold leading-none text-navy">{monitored.length}<span className="ml-1.5 text-[13px] font-semibold text-muted">of {assets.length} registered</span></p>}
                hint={pending.length ? `${pending.length} awaiting verification` : 'All registrations approved'} />
              <StatusTile label="Active alerts" icon={Bell} tone="bg-crit-soft text-crit" to="/app/alerts"
                value={<p className="tnum text-[26px] font-extrabold leading-none text-navy">{active.length}<span className="ml-1.5 text-[13px] font-semibold text-muted">open</span></p>}
                hint={newAlerts ? `${newAlerts} not yet acknowledged` : 'All alerts acknowledged'} />
              <StatusTile label="Open vulnerabilities" icon={Bug} tone="bg-med-soft text-med" to="/app/vulnerabilities"
                value={<p className="tnum text-[26px] font-extrabold leading-none text-navy">{score.openVulns}<span className="ml-1.5 text-[13px] font-semibold text-muted">findings</span></p>}
                hint={score.criticalOpen ? `${score.criticalOpen} critical · ${score.openVulns - score.criticalOpen} other` : 'None rated critical'} />
              <StatusTile label="Resolved incidents" icon={LifeBuoy} tone="bg-[#E3F3EC] text-[#17694A]" to="/app/incidents"
                value={<p className="tnum text-[26px] font-extrabold leading-none text-navy">{resolvedIncidents}<span className="ml-1.5 text-[13px] font-semibold text-muted">of {incidents.length}</span></p>}
                hint="Resolved or closed by our analysts" />
              <div className="hidden flex-col justify-between rounded-xl border border-line/80 bg-[linear-gradient(135deg,#102C43,#123C58)] p-3.5 text-white lg:flex">
                <div className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#8FD8DF]"><Sparkles size={13} aria-hidden />Next renewal</div>
                <div>
                  <p className="text-lg font-extrabold text-white">{nextRenewal}</p>
                  <p className="mt-0.5 text-[11.5px] text-[#B9D3E4]">{org.plan} plan · managed service</p>
                </div>
                <Link to="/app/subscription" className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-[#8FD8DF] hover:text-white">View subscription <ArrowRight size={13} aria-hidden /></Link>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <Avatar name="Daniel Mekonnen" size="sm" />
              <p className="min-w-[180px] flex-1 text-[12.5px] leading-5 text-muted">
                <span className="font-bold text-navy">Daniel Mekonnen</span> · Security Operations Lead, OnGuard. Your account team reviews every finding and alert with you.
              </p>
              <span className="chip hidden bg-soft text-muted sm:inline-flex">Account team · sample</span>
            </div>
          </div>
        </section>
      </div>

      {/* Row B — activity and asset health */}
      <div className="grid grid-cols-12 gap-5">
        <section aria-labelledby="activity-h" className="card col-span-12 p-5 sm:p-6 xl:col-span-8">
          <CardHeader title="Security activity" hint="Simulated monitoring activity and alerts over the last 7 days"
            action={<ViewAllLink to="/app/monitoring">Monitoring details</ViewAllLink>} />
          <div className="mt-3 flex flex-wrap items-center gap-5 text-[12px] font-semibold text-muted">
            <span className="flex items-center gap-2"><span className="h-1 w-4 rounded-full bg-teal" aria-hidden />Monitoring activity</span>
            <span className="flex items-center gap-2"><span className="h-1 w-4 rounded-full bg-navy" aria-hidden />Alerts raised</span>
          </div>
          <div className="mt-2">
            <ActivityChart data={series} height={252} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Events processed</p>
              <p className="tnum mt-1 text-xl font-extrabold text-navy">{weekEvents}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Alerts raised</p>
              <p className="tnum mt-1 text-xl font-extrabold text-navy">{weekAlerts}</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Average checks / asset / day</p>
              <p className="tnum mt-1 text-xl font-extrabold text-navy">{Math.round(weekEvents / Math.max(1, watchedCount(db, org.id) * 7))}<span className="ml-1 text-xs font-semibold text-muted">checks</span></p>
            </div>
          </div>
        </section>

        <section aria-labelledby="assets-h" className="card col-span-12 p-5 sm:p-6 xl:col-span-4">
          <CardHeader title="Asset health" hint="Registered websites, servers and applications" action={<ViewAllLink to="/app/assets">My Assets</ViewAllLink>} />
          <ul className="mt-2 divide-y divide-line">
            {monitored.map((a) => <AssetRow key={a.id} asset={a} />)}
          </ul>
          {pending.length > 0 && (
            <div className="mt-2 flex items-center gap-2.5 rounded-xl bg-med-soft px-3.5 py-3 text-[12px] font-semibold text-med">
              <Clock size={15} aria-hidden />{pending.length} asset{pending.length === 1 ? '' : 's'} awaiting verification
            </div>
          )}
          <div className="mt-4 border-t border-line pt-3 text-[11.5px] leading-5 text-muted">
            Last checks: {monitored[0]?.lastChecked ? timeAgo(monitored[0].lastChecked) : '—'} · checks run every {db.monitoring[org.id]?.interval ?? '15m'} (simulated)
          </div>
        </section>
      </div>

      {/* Row C — recommendations and events */}
      <div className="grid grid-cols-12 gap-5">
        <section aria-labelledby="recs-h" className="card col-span-12 p-5 sm:p-6 xl:col-span-5">
          <CardHeader title="Priority recommendations" hint="What to fix first, based on open simulated findings" />
          {recs.length === 0 ? (
            <EmptyState compact icon={TrendingUp} title="No urgent actions" text="There are no open findings or unacknowledged high alerts that need your attention right now." />
          ) : (
            <ol className="mt-4 space-y-2.5">
              {recs.map((r, i) => (
                <li key={r.id}>
                  <Link to={r.to} className="group flex gap-3 rounded-xl border border-line bg-white p-3.5 transition hover:border-teal/50 hover:shadow-md hover:shadow-navy/5">
                    <span className={cx('mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold', SEVERITY[r.severity].bg, SEVERITY[r.severity].text)}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-bold leading-snug text-navy group-hover:text-teal">{r.title}</span>
                      </span>
                      <span className="mt-1 block text-[12px] leading-5 text-muted line-clamp-2">{r.text}</span>
                      <span className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-muted">
                        <SeverityBadge severity={r.severity} />
                        <span className="truncate">{r.context}</span>
                      </span>
                    </span>
                    <ArrowRight size={15} className="mt-1 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-teal" aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="events-h" className="card col-span-12 p-5 sm:p-6 xl:col-span-7">
          <CardHeader title="Recent security events" hint="Newest simulated alerts, findings and incidents" action={<ViewAllLink to="/app/alerts">Threat alerts</ViewAllLink>} />
          {events.length === 0 ? (
            <EmptyState compact icon={ShieldAlert} title="No events yet" text="Security events will appear here as OnGuard monitoring detects activity." />
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {events.map((e) => {
                const [Icon, tone] = EVENT_STYLE[e.type]
                return (
                  <li key={e.id} className="flex items-start gap-3 py-3.5">
                    <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px]', tone)}><Icon size={16} aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-[13.5px] font-bold leading-snug text-navy">{e.title}</p>
                        <SeverityBadge severity={e.severity} />
                      </div>
                      <p className="mt-1 truncate text-[12px] text-muted">{e.type} · {assetName(db, e.assetId)} · {fmtDate(e.at)}</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[11.5px] font-semibold text-muted">{timeAgo(e.at)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function watchedCount(db: Parameters<typeof orgScore>[0], orgId: string): number {
  return db.assets.filter((a) => a.orgId === orgId && a.status === 'monitored').length
}
