import { useState, type ReactNode } from 'react'
import {
  Bell, CircleCheck, Copy, Mail, MessageSquare, Send, ShieldCheck, Unlink,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Field, InfoNote, Modal, PageHeader, Segmented, Toggle } from '../../components/ui'
import { NOTIFICATION_SEVERITY } from '../../utils/security'
import { cx } from '../../utils/format'
import type { NotificationSettings, NotificationSeverity } from '../../types'

const SEVERITY_OPTIONS = (Object.keys(NOTIFICATION_SEVERITY) as NotificationSeverity[]).map((v) => ({ value: v, label: NOTIFICATION_SEVERITY[v] }))
const TELEGRAM_CODE = 'OG-7K4Q-92'
const DEFAULT_SETTINGS: NotificationSettings = {
  email: { enabled: true, address: '', severity: 'high' },
  telegram: { enabled: false, connected: false, handle: '', severity: 'critical' },
  sms: { enabled: false, phone: '', severity: 'critical' },
}

function clone(s: NotificationSettings): NotificationSettings {
  return { email: { ...s.email }, telegram: { ...s.telegram }, sms: { ...s.sms } }
}

export default function Notifications() {
  const { db, org, canEdit, updateNotifications, toast } = useApp()
  const orgId = org?.id ?? ''
  const saved = db.notifications[orgId] ?? DEFAULT_SETTINGS
  const [draft, setDraft] = useState<NotificationSettings>(() => clone(saved))
  const [connectOpen, setConnectOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!org) return null

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  const setEmail = (patch: Partial<NotificationSettings['email']>) => setDraft((d) => ({ ...d, email: { ...d.email, ...patch } }))
  const setTelegram = (patch: Partial<NotificationSettings['telegram']>) => setDraft((d) => ({ ...d, telegram: { ...d.telegram, ...patch } }))
  const setSms = (patch: Partial<NotificationSettings['sms']>) => setDraft((d) => ({ ...d, sms: { ...d.sms, ...patch } }))

  function save() {
    if (draft.email.enabled && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.email.address.trim())) {
      toast('Enter a valid email address for email alerts.', 'error')
      document.getElementById('notify-email')?.focus()
      return
    }
    if (draft.sms.enabled && !/^\+?[\d\s()-]{9,18}$/.test(draft.sms.phone.trim())) {
      toast('Enter a valid phone number for SMS alerts.', 'error')
      document.getElementById('notify-sms')?.focus()
      return
    }
    updateNotifications(clone(draft))
    toast('Notification preferences saved. Delivery is simulated in this demo.', 'success')
  }

  function toggleTelegram(on: boolean) {
    if (on && !draft.telegram.connected) {
      setConnectOpen(true)
      return
    }
    setTelegram({ enabled: on })
  }

  function simulateConnect() {
    setTelegram({ connected: true, enabled: true, handle: '@selamawit_b' })
    setConnectOpen(false)
    toast('Telegram connected as @selamawit_b (demo). Save preferences to keep this change.', 'success')
  }

  function test(channel: string, ready: boolean) {
    if (!ready) {
      toast(`Turn on ${channel} alerts first.`, 'error')
      return
    }
    toast(`Demo: a test ${channel.toLowerCase()} alert would be sent now. Nothing was sent.`, 'info')
  }

  const emailReady = draft.email.enabled && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.email.address.trim())
  const telegramReady = draft.telegram.enabled && draft.telegram.connected
  const smsReady = draft.sms.enabled && /^\+?[\d\s()-]{9,18}$/.test(draft.sms.phone.trim())

  return (
    <div className="space-y-5">
      <PageHeader title="Notifications"
        subtitle="Choose how OnGuard reaches your team when something needs attention, and which severity levels each channel receives. Channels and delivery are simulated in this prototype." />

      <InfoNote>
        OnGuard analysts review critical and high alerts before they reach you. In this demo, no email, Telegram message or SMS is ever sent. Changes are saved in this browser.
      </InfoNote>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChannelCard icon={Mail} title="Email alerts" tone="bg-teal-100 text-teal" description="Send alerts to a shared security mailbox or distribution list."
          enabled={draft.email.enabled} disabled={!canEdit} onToggle={(v) => setEmail({ enabled: v })}
          footer={<button type="button" className="btn-ghost btn-sm" onClick={() => test('Email', emailReady)}><Send size={14} aria-hidden />Send test alert</button>}>
          <Field label="Send alerts to" htmlFor="notify-email">
            <input id="notify-email" type="email" className="field" placeholder="security@yourcompany.com" disabled={!draft.email.enabled || !canEdit}
              value={draft.email.address} onChange={(e) => setEmail({ address: e.target.value })} />
          </Field>
          <div className="mt-4">
            <p className="label">Alert level</p>
            <Segmented ariaLabel="Email alert severity" options={SEVERITY_OPTIONS} value={draft.email.severity}
              onChange={(v) => setEmail({ severity: v })} className={!draft.email.enabled ? 'pointer-events-none opacity-50' : ''} />
          </div>
        </ChannelCard>

        <ChannelCard icon={Send} title="Telegram alerts" tone="bg-[#E4F1F8] text-[#1E6E9C]" description="Fast alerts in a channel your team already checks on the phone."
          enabled={draft.telegram.enabled} disabled={!canEdit} onToggle={toggleTelegram}
          footer={<button type="button" className="btn-ghost btn-sm" onClick={() => test('Telegram', telegramReady)}><Send size={14} aria-hidden />Send test alert</button>}>
          {draft.telegram.connected ? (
            <div className="rounded-xl border border-[#CDE7DB] bg-[#F3FAF6] p-4">
              <div className="flex items-center gap-3">
                <span className="pulse-dot size-2.5 rounded-full bg-[#2E9E74]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-navy">Connected as {draft.telegram.handle}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">Demo connection · no bot is contacted</p>
                </div>
              </div>
              <button type="button" disabled={!canEdit} className="btn-outline btn-sm mt-3.5"
                onClick={() => { setTelegram({ connected: false, enabled: false, handle: '' }); toast('Telegram disconnected (demo).', 'info') }}>
                <Unlink size={14} aria-hidden />Disconnect
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#C3D2DE] bg-soft/60 p-4">
              <p className="text-[13px] font-bold text-navy">Not connected</p>
              <p className="mt-1 text-[12px] leading-5 text-muted">Connect a Telegram chat to receive alerts there. In production this links your team chat to the OnGuard alert bot.</p>
              <button type="button" className="btn-dark btn-sm mt-3.5" disabled={!canEdit} onClick={() => setConnectOpen(true)}>
                <Send size={14} aria-hidden />Connect Telegram
              </button>
            </div>
          )}
          <div className="mt-4">
            <p className="label">Alert level</p>
            <Segmented ariaLabel="Telegram alert severity" options={SEVERITY_OPTIONS} value={draft.telegram.severity}
              onChange={(v) => setTelegram({ severity: v })} className={!draft.telegram.connected ? 'pointer-events-none opacity-50' : ''} />
          </div>
        </ChannelCard>

        <ChannelCard icon={MessageSquare} title="SMS alerts" tone="bg-med-soft text-med" description="Text messages for urgent alerts when nobody is looking at email."
          enabled={draft.sms.enabled} disabled={!canEdit} onToggle={(v) => setSms({ enabled: v })}
          footer={<button type="button" className="btn-ghost btn-sm" onClick={() => test('SMS', smsReady)}><Send size={14} aria-hidden />Send test alert</button>}>
          <Field label="Send SMS to" htmlFor="notify-sms">
            <input id="notify-sms" type="tel" className="field" placeholder="+251 9xx xxx xxx" disabled={!draft.sms.enabled || !canEdit}
              value={draft.sms.phone} onChange={(e) => setSms({ phone: e.target.value })} />
          </Field>
          <div className="mt-4">
            <p className="label">Alert level</p>
            <Segmented ariaLabel="SMS alert severity" options={SEVERITY_OPTIONS} value={draft.sms.severity}
              onChange={(v) => setSms({ severity: v })} className={!draft.sms.enabled ? 'pointer-events-none opacity-50' : ''} />
          </div>
          <p className="mt-4 rounded-lg bg-med-soft px-3 py-2 text-[11.5px] leading-5 text-med">
            SMS alerts are included on the <strong className="font-bold">Enterprise</strong> plan. On Professional you can prepare the setting; it becomes active after an upgrade.
          </p>
        </ChannelCard>
      </div>

      {/* Severity guide */}
      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-soft text-navy"><Bell size={17} aria-hidden /></span>
          <div>
            <h2 className="text-[15px] font-bold text-navy">What each alert level includes</h2>
            <div className="mt-3 grid gap-3 text-[13px] leading-5 sm:grid-cols-3">
              <p><strong className="font-bold text-navy">Critical only</strong><br /><span className="text-muted">Findings and alerts that need action now, such as an exposed administrative interface or card-testing traffic.</span></p>
              <p><strong className="font-bold text-navy">High and above</strong><br /><span className="text-muted">Critical and high alerts, such as repeated failed sign-ins or outdated server software.</span></p>
              <p><strong className="font-bold text-navy">All security alerts</strong><br /><span className="text-muted">Everything, including medium and low alerts and monitoring warnings.</span></p>
            </div>
          </div>
        </div>
      </section>

      {/* Save bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        {dirty ? (
          <p className="flex items-center gap-2 text-[13px] font-semibold text-med"><span className="size-2 rounded-full bg-med" aria-hidden />You have unsaved changes.</p>
        ) : (
          <p className="flex items-center gap-2 text-[13px] font-semibold text-[#17694A]"><CircleCheck size={16} aria-hidden />All changes saved</p>
        )}
        <div className="flex items-center gap-2.5">
          {!canEdit && <span className="text-[12px] font-medium text-muted">Read-only role (Security Viewer)</span>}
          {dirty && <button type="button" className="btn-outline" onClick={() => setDraft(clone(saved))} disabled={!canEdit}>Discard</button>}
          <button type="button" className="btn-primary" onClick={save} disabled={!dirty || !canEdit}>Save preferences</button>
        </div>
      </div>

      {/* Telegram connect modal */}
      <Modal open={connectOpen} onClose={() => setConnectOpen(false)} title="Connect Telegram" width="max-w-md"
        subtitle="Link a Telegram chat to receive OnGuard security alerts. This is a simulated connection for the demo."
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setConnectOpen(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={simulateConnect}><ShieldCheck size={16} aria-hidden />Simulate connection</button>
          </>
        }>
        <ol className="space-y-4">
          <li className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold text-white">1</span>
            <p className="text-[13px] leading-6 text-ink">Open Telegram and search for the OnGuard alerts bot. In production this would be your organization&apos;s private alert chat.</p>
          </li>
          <li className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold text-white">2</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] leading-6 text-ink">Send this one-time code to the bot:</p>
              <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-line bg-soft px-4 py-3">
                <span className="mono text-[15px] font-bold tracking-[0.12em] text-navy">{TELEGRAM_CODE}</span>
                <button type="button" className="btn-ghost btn-sm" onClick={() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800) }}>
                  {copied ? <><CircleCheck size={14} aria-hidden />Copied</> : <><Copy size={14} aria-hidden />Copy</>}
                </button>
              </div>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-bold text-white">3</span>
            <p className="text-[13px] leading-6 text-ink">Wait for the bot to confirm. In this demo, press &ldquo;Simulate connection&rdquo; to see the connected state.</p>
          </li>
        </ol>
        <InfoNote className="mt-5">No Telegram API is called and the code is not a real credential.</InfoNote>
      </Modal>
    </div>
  )
}

function ChannelCard({ icon: Icon, title, tone, description, enabled, onToggle, disabled, children, footer }: {
  icon: LucideIcon; title: string; tone: string; description: string; enabled: boolean; onToggle: (v: boolean) => void;
  disabled?: boolean; children: ReactNode; footer?: ReactNode
}) {
  return (
    <section className={cx('card flex flex-col p-5 transition sm:p-6', enabled && 'border-teal/40 shadow-[0_8px_30px_rgba(8,126,139,0.08)]')}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', tone)}><Icon size={18} aria-hidden /></span>
          <div>
            <h2 className="text-[15px] font-bold text-navy">{title}</h2>
            <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">{enabled ? 'On' : 'Off'}</p>
          </div>
        </div>
        <Toggle label={`Turn ${title} ${enabled ? 'off' : 'on'}`} checked={enabled} onChange={onToggle} disabled={disabled} />
      </div>
      <p className="mt-3.5 text-[13px] leading-6 text-muted">{description}</p>
      <div className="mt-4 flex-1">{children}</div>
      {footer && <div className="mt-4 border-t border-line pt-3">{footer}</div>}
    </section>
  )
}
