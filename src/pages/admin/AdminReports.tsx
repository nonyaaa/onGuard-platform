import { useMemo, useState } from 'react'
import { Download, Eye, FileText, Search, Sparkles } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Drawer, EmptyState, Field, InfoNote, KpiCard, Modal, PageHeader, StatusPill,
} from '../../components/ui'
import { ReportDocument } from '../../components/ReportDocument'
import { orgName, scoreTone } from '../../utils/security'
import { cx, fmtDate, periodOf } from '../../utils/format'
import { downloadReportPdf } from '../../utils/pdf'
import type { Report } from '../../types'

export default function AdminReports() {
  const { db, generateReport, setReportStatus, toast } = useApp()
  const [query, setQuery] = useState('')
  const [orgFilter, setOrgFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')
  const [viewId, setViewId] = useState<string | null>(null)
  const [genOpen, setGenOpen] = useState(false)
  const [genOrg, setGenOrg] = useState(db.orgs[0]?.id ?? '')
  const [genPeriod, setGenPeriod] = useState<'current' | 'previous'>('current')

  const periods = useMemo(() => {
    const now = new Date()
    return {
      current: periodOf(now),
      previous: periodOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }
  }, [])

  const reports = useMemo(() => [...db.reports].sort((a, b) => b.generatedAt.localeCompare(a.generatedAt)), [db.reports])
  const selected = reports.find((r) => r.id === viewId) ?? null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reports.filter((r) => {
      if (orgFilter !== 'all' && r.orgId !== orgFilter) return false
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (q && !`${r.periodLabel} ${orgName(db, r.orgId)} ${r.summary}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [reports, query, orgFilter, statusFilter, db])

  function download(r: Report) {
    try {
      downloadReportPdf(r, db.orgs.find((o) => o.id === r.orgId))
      toast('PDF report generated and downloaded (simulated data).', 'success')
    } catch {
      toast('The PDF could not be generated in this browser.', 'error')
    }
  }

  function toggleStatus(r: Report) {
    const next = r.status === 'published' ? 'draft' : 'published'
    setReportStatus(r.id, next)
    toast(next === 'published'
      ? `${r.periodLabel} report for ${orgName(db, r.orgId)} is now visible to the customer.`
      : `${r.periodLabel} report moved back to draft.`, 'success')
  }

  function generate() {
    const p = genPeriod === 'current' ? periods.current : periods.previous
    if (!genOrg) return
    const rep = generateReport(genOrg, p.key, p.label, 'draft')
    if (!rep) {
      toast('Could not generate the report. Choose an organization.', 'error')
      return
    }
    setGenOpen(false)
    setViewId(rep.id)
    toast(`Draft ${p.label} report generated for ${orgName(db, genOrg)} from simulated data.`, 'success')
  }

  const draftCount = reports.filter((r) => r.status === 'draft').length
  const withReports = new Set(reports.map((r) => r.orgId)).size

  return (
    <div className="space-y-5">
      <PageHeader title="Reports Management"
        subtitle="Monthly customer reports across all organizations. Review, publish or regenerate demonstration reports from the current simulated data."
        actions={<button type="button" className="btn-primary" onClick={() => setGenOpen(true)}><Sparkles size={16} aria-hidden />Generate demo report</button>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Reports available" value={reports.length} icon={FileText} tone="navy" hint="Across all reporting periods" />
        <KpiCard label="Published" value={reports.length - draftCount} icon={FileText} tone="green" hint="Visible in the customer portal" />
        <KpiCard label="Drafts" value={draftCount} icon={FileText} tone="amber" hint="Not yet published to customers" />
        <KpiCard label="Customers with reports" value={`${withReports} of ${db.orgs.length}`} icon={FileText} tone="teal" hint="Others can receive a generated report" />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="field !pl-9" placeholder="Search by organization or period" aria-label="Search reports"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field !w-auto" aria-label="Filter by organization" value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
          <option value="all">All organizations</option>
          {db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Filter by report status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}>
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={FileText} title="No reports match your filters" text="Try a different search, or generate a new demonstration report for a customer."
              action={<button type="button" className="btn-primary" onClick={() => setGenOpen(true)}><Sparkles size={16} aria-hidden />Generate demo report</button>} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead className="border-b border-line bg-soft/70">
                <tr>
                  <th scope="col" className="th">Report</th>
                  <th scope="col" className="th">Organization</th>
                  <th scope="col" className="th">Status</th>
                  <th scope="col" className="th">Score</th>
                  <th scope="col" className="th">Generated</th>
                  <th scope="col" className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((r) => (
                  <tr key={r.id} onClick={() => setViewId(r.id)} className="group cursor-pointer transition hover:bg-soft/60">
                    <td className="td">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setViewId(r.id) }} className="cursor-pointer text-left">
                        <span className="block text-[13.5px] font-bold text-navy group-hover:text-teal">{r.periodLabel} security report</span>
                        <span className="mt-0.5 block text-[11.5px] text-muted">Monthly assessment · {r.metrics.openFindings} open findings in report</span>
                      </button>
                    </td>
                    <td className="td text-[13px]">{orgName(db, r.orgId)}</td>
                    <td className="td">
                      <StatusPill label={r.status === 'published' ? 'Published' : 'Draft'} cls={r.status === 'published' ? 'bg-[#E3F3EC] text-[#17694A]' : 'bg-med-soft text-med'} dot />
                    </td>
                    <td className="td">
                      <span className="tnum text-[14px] font-extrabold text-navy">{r.score}</span>
                      <span className="ml-1.5 text-[11.5px] text-muted">{scoreTone(r.score).grade}</span>
                    </td>
                    <td className="td whitespace-nowrap text-[12.5px] text-muted">{fmtDate(r.generatedAt)}</td>
                    <td className="td">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" className="btn-soft btn-sm" onClick={(e) => { e.stopPropagation(); setViewId(r.id) }}><Eye size={14} aria-hidden />View</button>
                        <button type="button" className="btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); download(r) }}><Download size={14} aria-hidden />PDF</button>
                        <button type="button" className="btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); toggleStatus(r) }}>
                          {r.status === 'published' ? 'Move to draft' : 'Publish'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-[12px] font-medium text-muted">Showing {filtered.length} of {reports.length} reports. All reports contain simulated demonstration data.</p>

      {/* Report viewer */}
      <Drawer open={!!selected} onClose={() => setViewId(null)} width="max-w-3xl"
        title={selected ? `${selected.periodLabel} security report` : ''}
        subtitle={selected ? orgName(db, selected.orgId) : undefined}
        eyebrow={selected && (
          <>
            <StatusPill label={selected.status === 'published' ? 'Published' : 'Draft'} cls={selected.status === 'published' ? 'bg-[#E3F3EC] text-[#17694A]' : 'bg-med-soft text-med'} dot />
            <StatusPill label={`Score ${selected.score} · ${scoreTone(selected.score).grade}`} cls="bg-soft text-navy" />
          </>
        )}
        footer={selected && (
          <>
            <button type="button" className="btn-outline" onClick={() => setViewId(null)}>Close</button>
            <button type="button" className="btn-primary" onClick={() => toggleStatus(selected)}>
              {selected.status === 'published' ? 'Move back to draft' : 'Publish to customer'}
            </button>
          </>
        )}>
        {selected && <ReportDocument report={selected} org={db.orgs.find((o) => o.id === selected.orgId)} />}
      </Drawer>

      {/* Generate modal */}
      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="Generate a demonstration report" width="max-w-md"
        subtitle="Builds a report from the organization's current simulated data. It is saved as a draft until you publish it."
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setGenOpen(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={generate}><Sparkles size={16} aria-hidden />Generate draft report</button>
          </>
        }>
        <div className="space-y-4">
          <Field label="Customer organization" htmlFor="gen-org" required>
            <select id="gen-org" className="field" value={genOrg} onChange={(e) => setGenOrg(e.target.value)}>
              {db.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </Field>
          <Field label="Reporting period" htmlFor="gen-period" hint="A report for the same customer and period is replaced if it already exists." required>
            <select id="gen-period" className="field" value={genPeriod} onChange={(e) => setGenPeriod(e.target.value as 'current' | 'previous')}>
              <option value="current">{periods.current.label} (current month)</option>
              <option value="previous">{periods.previous.label} (previous month)</option>
            </select>
          </Field>
          {genOrg && ['org_abyssinia', 'org_learning', 'org_medical', 'org_bluepeak'].includes(genOrg) && genPeriod === 'previous' && (
            <p className={cx('rounded-xl bg-soft px-4 py-3 text-xs leading-5 text-muted')}>
              A report for this organization and period already exists. Generating it again replaces that report with one built from the current data.
            </p>
          )}
          <InfoNote>The generated report uses the security score, findings and alerts currently stored in this demo. No real assessment is performed.</InfoNote>
        </div>
      </Modal>
    </div>
  )
}
