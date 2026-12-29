import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Download, FileText } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { EmptyState, PageHeader, ScoreRing, StatusPill } from '../../components/ui'
import { ReportDocument } from '../../components/ReportDocument'
import { cx, fmtDate } from '../../utils/format'
import { scoreTone } from '../../utils/security'
import { downloadReportPdf } from '../../utils/pdf'

export default function Reports() {
  const { db, org, toast } = useApp()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  if (!org) return null

  const reports = db.reports
    .filter((r) => r.orgId === org.id)
    .sort((a, b) => b.period.localeCompare(a.period))
  const selected = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null

  function downloadLatest() {
    if (!selected) return
    try {
      downloadReportPdf(selected, org ?? undefined)
      toast('PDF report generated and downloaded (simulated report data).', 'success')
    } catch {
      toast('The PDF could not be generated in this browser.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Security Reports"
        subtitle={<>Monthly security assessments for <strong className="font-semibold text-ink">{org.name}</strong>, written for decision-makers. Every figure in these reports is simulated demonstration data.</>}
        actions={selected && (
          <button type="button" className="btn-primary" onClick={downloadLatest}><Download size={16} aria-hidden />Download {selected.periodLabel.split(' ')[0]} report</button>
        )}
      />

      {reports.length === 0 ? (
        <div className="card p-6 sm:p-10">
          <EmptyState icon={FileText} title="No reports yet"
            text="OnGuard prepares a monthly report at the end of each reporting period. Your first report will appear here after your first full month of monitoring. In this demo, an OnGuard analyst can also generate a report from the operations portal."
            action={<Link to="/app/assets" className="btn-outline">Check your assets</Link>} />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
          {/* Period list */}
          <aside className="space-y-4">
            <div className="card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-[15px] font-bold text-navy">Reporting periods</h2>
                <p className="mt-0.5 text-xs text-muted">{reports.length} report{reports.length === 1 ? '' : 's'} available</p>
              </div>
              <ul className="divide-y divide-line">
                {reports.map((r, i) => {
                  const active = selected?.id === r.id
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => setSelectedId(r.id)} aria-current={active ? 'true' : undefined}
                        className={cx('flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition', active ? 'bg-teal-100/50' : 'hover:bg-soft/70')}>
                        <span className={cx('grid size-9 shrink-0 place-items-center rounded-[10px]', active ? 'bg-teal text-white' : 'bg-soft text-navy')}>
                          <CalendarDays size={16} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className={cx('truncate text-[13.5px] font-bold', active ? 'text-navy' : 'text-ink')}>{r.periodLabel}</span>
                            {i === 0 && <span className="chip bg-teal text-white !px-1.5 !py-0.5 !text-[9.5px]">Latest</span>}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] text-muted">Generated {fmtDate(r.generatedAt)}</span>
                        </span>
                        <span className={cx('tnum grid size-9 shrink-0 place-items-center rounded-full text-[12px] font-extrabold', 'bg-white text-navy ring-1 ring-line')}>{r.score}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>

            {selected && (
              <div className="card p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Selected report</p>
                <div className="mt-3 flex items-center gap-4">
                  <ScoreRing score={selected.score} size={92} />
                  <div>
                    <p className="text-[15px] font-extrabold text-navy">{selected.periodLabel}</p>
                    <p className="mt-1 text-xs text-muted">Score: {scoreTone(selected.score).grade}</p>
                    <div className="mt-2"><StatusPill label={selected.status === 'published' ? 'Published' : 'Draft'} cls={selected.status === 'published' ? 'bg-[#E3F3EC] text-[#17694A]' : 'bg-med-soft text-med'} dot /></div>
                  </div>
                </div>
                <p className="mt-4 text-[12px] leading-5 text-muted">The report on the right is the full document. Download it as a formatted PDF to share with management or your board.</p>
              </div>
            )}
          </aside>

          {/* Document */}
          <div className="min-w-0">
            {selected && <ReportDocument key={selected.id} report={selected} org={org} onDownload={downloadLatest} />}
          </div>
        </div>
      )}
    </div>
  )
}
