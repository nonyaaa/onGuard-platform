import { CalendarDays, Check, Download, MapPin } from 'lucide-react'
import type { Organization, Report, Severity } from '../types'
import { activitySeries, scoreTone, SEVERITY } from '../utils/security'
import { fmtDate } from '../utils/format'
import { SeverityDonut, TrendArea } from './charts'
import { StatusPill } from './ui'
import { downloadReportPdf } from '../utils/pdf'

const SEV_KEYS: Severity[] = ['critical', 'high', 'medium', 'low', 'info']

/** Full report document: used on the customer Reports page and in the admin report drawer. */
export function ReportDocument({ report, org, onDownload }: { report: Report; org: Organization | undefined; onDownload?: () => void }) {
  const trend = activitySeries(`${report.orgId}-${report.period}`, 7)
  const grade = scoreTone(report.score).grade
  const download = onDownload ?? (() => downloadReportPdf(report, org))

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,44,67,0.04)]">
      {/* Header band */}
      <header className="relative overflow-hidden bg-[linear-gradient(130deg,#102C43_0%,#123955_62%,#0E4E5C_100%)] px-6 py-7 text-white sm:px-8 sm:py-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[#2FB6C1]/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8FD8DF]">Monthly security report</p>
            <h2 className="mt-2 text-[28px] font-extrabold leading-none !text-white sm:text-[32px]">{report.periodLabel}</h2>
            <p className="mt-3 text-[15px] font-bold text-white">{org?.name ?? 'Customer organization'}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B9D3E4]">
              {org?.industry && <span>{org.industry}</span>}
              {org?.location && <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden />{org.location}</span>}
              <span className="inline-flex items-center gap-1"><CalendarDays size={12} aria-hidden />Generated {fmtDate(report.generatedAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-5 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-4 backdrop-blur-sm">
            <div>
              <p className="tnum text-[40px] font-extrabold leading-none text-white">{report.score}<span className="ml-1 text-base font-semibold text-[#B9D3E4]">/100</span></p>
              <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8FD8DF]">{grade}</p>
            </div>
            <div className="h-12 w-px bg-white/15" aria-hidden />
            <div className="text-xs leading-5 text-[#C9DDEB]">
              <p className="font-bold text-white">Security posture</p>
              <p>Simulated score</p>
              {report.status === 'draft' && <StatusPill label="Draft" cls="mt-1.5 bg-white/15 text-white" />}
            </div>
          </div>
        </div>
      </header>

      <div className="space-y-8 px-6 py-7 sm:px-8 sm:py-8">
        {/* Summary + risk */}
        <section>
          <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-teal">Executive summary</h3>
          <p className="mt-3 max-w-3xl text-[15px] leading-7 text-ink">{report.summary}</p>
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-line bg-soft px-4 py-3.5">
            <span className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Risk assessment</span>
            <p className="flex-1 text-sm leading-6 text-ink">{report.riskSummary}</p>
          </div>
        </section>

        {/* Metrics */}
        <section>
          <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-teal">At a glance</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ['Assets monitored', `${report.metrics.monitored} of ${report.metrics.assets}`],
              ['Open findings', String(report.metrics.openFindings)],
              ['Resolved findings', String(report.metrics.resolvedFindings)],
              ['Alerts raised', String(report.metrics.alerts)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-line bg-white px-4 py-3.5">
                <dt className="text-xs font-semibold text-muted">{label}</dt>
                <dd className="tnum mt-1.5 text-2xl font-extrabold leading-none text-navy">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Charts */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-teal">Finding breakdown</h3>
            <div className="mt-4 flex flex-wrap items-center gap-6">
              <SeverityDonut counts={report.breakdown} size={158} />
              <ul className="min-w-[150px] flex-1 space-y-2.5">
                {SEV_KEYS.map((k) => (
                  <li key={k} className="flex items-center justify-between gap-4 text-sm">
                    <span className="flex items-center gap-2 text-ink">
                      <span className="size-2.5 rounded-full" style={{ background: SEVERITY[k].hex }} aria-hidden />{SEVERITY[k].label}
                    </span>
                    <span className="tnum font-bold text-navy">{report.breakdown[k]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-teal">Security event trend</h3>
            <p className="mt-1 text-xs text-muted">Simulated monitoring activity across the reporting week.</p>
            <div className="mt-2">
              <TrendArea data={trend} height={186} />
            </div>
          </div>
        </section>

        {/* Highlights + recommendations */}
        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-teal">Key observations</h3>
            <ul className="mt-4 space-y-3">
              {report.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-sm leading-6 text-ink">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" aria-hidden />{h}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-teal">Recommendations</h3>
            <ol className="mt-4 space-y-3">
              {report.recommendations.map((r, i) => (
                <li key={r} className="flex gap-3 text-sm leading-6 text-ink">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-navy text-[10px] font-bold text-white">{i + 1}</span>
                  {r}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="max-w-xl text-xs leading-5 text-muted">
            <strong className="font-bold text-ink">Simulated demonstration report.</strong> All organizations, findings, scores and events in this document are sample data from the OnGuard prototype. It is not the result of a real security assessment.
          </p>
          <button type="button" className="btn-primary" onClick={download}>
            <Download size={16} aria-hidden />Download PDF report
          </button>
        </footer>
      </div>
    </article>
  )
}

/** Compact list of a report's recommendations, used in admin summaries. */
export function RecommendationList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((r) => (
        <li key={r} className="flex gap-2 text-[13px] leading-5 text-ink">
          <Check size={15} className="mt-0.5 shrink-0 text-teal" aria-hidden />{r}
        </li>
      ))}
    </ul>
  )
}
