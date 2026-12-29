import { jsPDF } from 'jspdf'
import type { Organization, Report, Severity } from '../types'

type RGB = [number, number, number]

const NAVY: RGB = [16, 44, 67]
const TEAL: RGB = [8, 126, 139]
const INK: RGB = [24, 50, 71]
const BODY: RGB = [62, 84, 104]
const MUTED: RGB = [98, 116, 133]
const LINE: RGB = [220, 230, 237]
const SOFT: RGB = [243, 247, 250]
const WHITE: RGB = [255, 255, 255]

const SEV: { key: Severity; label: string; color: RGB }[] = [
  { key: 'critical', label: 'Critical', color: [180, 35, 47] },
  { key: 'high', label: 'High', color: [194, 65, 12] },
  { key: 'medium', label: 'Medium', color: [183, 121, 31] },
  { key: 'low', label: 'Low', color: [15, 118, 110] },
  { key: 'info', label: 'Informational', color: [124, 141, 161] },
]

function grade(score: number): string {
  if (score >= 90) return 'Excellent'
  if (score >= 80) return 'Good'
  if (score >= 65) return 'Fair'
  return 'At risk'
}

function scoreColor(score: number): RGB {
  if (score >= 90) return [14, 159, 122]
  if (score >= 80) return TEAL
  if (score >= 65) return [183, 121, 31]
  return [180, 35, 47]
}

/** Builds and downloads a polished PDF of a demonstration security report. */
export function downloadReportPdf(report: Report, org: Organization | undefined): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  const M = 18
  const CW = W - M * 2
  const orgName = org?.name ?? 'Customer organization'

  const footer = () => {
    const pages = doc.getNumberOfPages()
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i)
      doc.setDrawColor(...LINE)
      doc.setLineWidth(0.2)
      doc.line(M, 282, W - M, 282)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.2)
      doc.setTextColor(...MUTED)
      doc.text('OnGuard Security Platform  ·  Simulated demonstration report — not a real security assessment.', M, 287)
      doc.text(`Page ${i} of ${pages}`, W - M, 287, { align: 'right' })
    }
  }

  /* ------------------------------ Cover band ------------------------------ */
  doc.setFillColor(...NAVY)
  doc.rect(0, 0, W, 44, 'F')
  // Shield mark
  doc.setFillColor(...WHITE)
  doc.roundedRect(M, 11, 9, 10.5, 1.6, 1.6, 'F')
  doc.setDrawColor(...NAVY)
  doc.setLineWidth(1)
  doc.circle(M + 4.5, 16, 2.4, 'S')
  doc.setFillColor(...TEAL)
  doc.circle(M + 4.5, 16, 0.95, 'F')
  doc.setTextColor(...WHITE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  doc.text('OnGuard', M + 12, 17)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.6)
  doc.setTextColor(160, 190, 212)
  doc.text('C Y B E R S E C U R I T Y   T E C H N O L O G I E S', M + 12, 21.5)
  doc.setFontSize(7.4)
  doc.text('Monthly Security Report', W - M, 15, { align: 'right' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(...WHITE)
  doc.text(report.periodLabel, W - M, 22.5, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.2)
  doc.setTextColor(160, 190, 212)
  doc.text(report.status === 'published' ? 'Final report' : 'Draft report', W - M, 28, { align: 'right' })
  doc.setFillColor(...TEAL)
  doc.rect(0, 42.2, W, 1.8, 'F')

  let y = 56
  doc.setTextColor(...NAVY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(orgName, M, y)
  y += 5.6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  const sub = [org?.industry, org?.location].filter(Boolean).join('  ·  ')
  doc.text(sub || 'Customer organization', M, y)
  y += 4.6
  doc.setFontSize(8)
  const generated = new Date(report.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  doc.text(`Generated ${generated}  ·  Prepared by OnGuard Cybersecurity Technologies  ·  Simulated demonstration data`, M, y)
  y += 8

  /* ------------------------------ Score panel ------------------------------ */
  const panelH = 38
  doc.setFillColor(...SOFT)
  doc.setDrawColor(...LINE)
  doc.roundedRect(M, y, CW, panelH, 3, 3, 'FD')
  doc.setFillColor(...scoreColor(report.score))
  doc.roundedRect(M, y, 2.4, panelH, 1.2, 1.2, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(33)
  doc.setTextColor(...scoreColor(report.score))
  doc.text(String(report.score), M + 8, y + 21)
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text('/ 100', M + 8 + doc.getTextWidth(String(report.score)) + 2, y + 21)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(...NAVY)
  doc.text(`Security score: ${grade(report.score)}`, M + 8, y + 29)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.4)
  doc.setTextColor(...MUTED)
  doc.text('Derived from simulated findings', M + 8, y + 33.4)

  doc.setDrawColor(...LINE)
  doc.line(M + 58, y + 7, M + 58, y + panelH - 7)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.4)
  doc.setTextColor(...NAVY)
  doc.text('Risk assessment summary', M + 64, y + 9.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.4)
  doc.setTextColor(...BODY)
  const riskLines = doc.splitTextToSize(report.riskSummary, CW - 70) as string[]
  doc.text(riskLines.slice(0, 5), M + 64, y + 15.2, { lineHeightFactor: 1.45 })
  y += panelH + 9

  /* --------------------------- Text section helpers --------------------------- */
  const ensure = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage()
      y = 24
    }
  }
  const sectionTitle = (title: string) => {
    ensure(20)
    doc.setFillColor(...TEAL)
    doc.roundedRect(M, y - 3.6, 1.6, 5, 0.8, 0.8, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11.5)
    doc.setTextColor(...NAVY)
    doc.text(title, M + 5, y)
    y += 7.5
  }
  const paragraph = (text: string, size = 9.4) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...BODY)
    const lines = doc.splitTextToSize(text, CW) as string[]
    const lh = size * 0.52
    for (const line of lines) {
      ensure(lh + 2)
      doc.text(line, M, y)
      y += lh
    }
    y += 3.5
  }

  /* ------------------------------ Metrics row ------------------------------ */
  const metrics: [string, string][] = [
    ['Assets monitored', `${report.metrics.monitored} of ${report.metrics.assets}`],
    ['Open findings', String(report.metrics.openFindings)],
    ['Resolved findings', String(report.metrics.resolvedFindings)],
    ['Alerts raised', String(report.metrics.alerts)],
  ]
  ensure(28)
  const gap = 4
  const boxW = (CW - gap * 3) / 4
  metrics.forEach(([label, value], i) => {
    const x = M + i * (boxW + gap)
    doc.setFillColor(...WHITE)
    doc.setDrawColor(...LINE)
    doc.roundedRect(x, y, boxW, 19, 2.4, 2.4, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.2)
    doc.setTextColor(...MUTED)
    doc.text(label, x + 4, y + 6.5)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14.5)
    doc.setTextColor(...NAVY)
    doc.text(value, x + 4, y + 14.6)
  })
  y += 27

  /* ---------------------------- Executive summary ---------------------------- */
  sectionTitle('Executive summary')
  paragraph(report.summary)

  /* ----------------------------- Finding breakdown ----------------------------- */
  sectionTitle('Finding breakdown')
  const total = SEV.reduce((sum, s) => sum + report.breakdown[s.key], 0)
  const maxCount = Math.max(1, ...SEV.map((s) => report.breakdown[s.key]))
  ensure(SEV.length * 8 + 4)
  for (const s of SEV) {
    const count = report.breakdown[s.key]
    doc.setFillColor(...s.color)
    doc.circle(M + 1.6, y - 1.1, 1.25, 'F')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.8)
    doc.setTextColor(...INK)
    doc.text(s.label, M + 6, y)
    doc.setFillColor(232, 238, 243)
    doc.roundedRect(M + 40, y - 3, 100, 3.2, 1.6, 1.6, 'F')
    if (count > 0) {
      doc.setFillColor(...s.color)
      doc.roundedRect(M + 40, y - 3, Math.max(3.2, (count / maxCount) * 100), 3.2, 1.6, 1.6, 'F')
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.8)
    doc.setTextColor(...NAVY)
    doc.text(String(count), M + 146, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.6)
    doc.setTextColor(...MUTED)
    doc.text(total ? `${Math.round((count / total) * 100)}%` : '0%', M + 156, y)
    y += 7.4
  }
  doc.setFontSize(7.4)
  doc.setTextColor(...MUTED)
  y += 1
  doc.text(`Total findings recorded in this period: ${total}`, M, y)
  y += 9

  /* ------------------------------- Highlights ------------------------------- */
  sectionTitle('Key observations')
  report.highlights.forEach((h) => {
    const lines = doc.splitTextToSize(h, CW - 6) as string[]
    ensure(lines.length * 4.6 + 2)
    doc.setFillColor(...TEAL)
    doc.circle(M + 1.4, y - 1.2, 0.8, 'F')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...BODY)
    doc.text(lines, M + 6, y, { lineHeightFactor: 1.45 })
    y += lines.length * 4.6 + 1.6
  })
  y += 6

  /* ------------------------------ Recommendations ------------------------------ */
  sectionTitle('Recommendations')
  report.recommendations.forEach((rec, i) => {
    const lines = doc.splitTextToSize(rec, CW - 10) as string[]
    ensure(lines.length * 4.6 + 3)
    doc.setFillColor(...NAVY)
    doc.circle(M + 2.2, y - 1.15, 2.2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.setTextColor(...WHITE)
    doc.text(String(i + 1), M + 2.2, y - 0.1, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...BODY)
    doc.text(lines, M + 8, y, { lineHeightFactor: 1.45 })
    y += lines.length * 4.6 + 2.6
  })
  y += 5

  /* ------------------------------- Disclaimer ------------------------------- */
  ensure(30)
  doc.setFillColor(...SOFT)
  doc.setDrawColor(...LINE)
  doc.roundedRect(M, y, CW, 22, 2.4, 2.4, 'FD')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...NAVY)
  doc.text('About this report', M + 4, y + 5.6)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.6)
  doc.setTextColor(...MUTED)
  const about = 'This document is produced by the OnGuard Security Platform demonstration prototype. Organizations, assets, findings, alerts and scores are simulated sample data. It is not the result of a security assessment, penetration test or live monitoring of any real system.'
  doc.text(doc.splitTextToSize(about, CW - 8) as string[], M + 4, y + 10.2, { lineHeightFactor: 1.45 })

  footer()
  const safeName = orgName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
  doc.save(`OnGuard-Report-${safeName}-${report.periodLabel.replace(/\s+/g, '-')}.pdf`)
}
