import { useState, type FormEvent } from 'react'
import {
  Building2, Check, CircleCheck, KeyRound, LockKeyhole, Plus, ShieldAlert, ShieldCheck, Trash2, UserPlus,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  Avatar, Field, InfoNote, Modal, PageHeader, StatusPill,
} from '../../components/ui'
import { INDUSTRIES, ROLE_INFO, ROLE_LABEL } from '../../utils/security'
import { cx, fmtDate } from '../../utils/format'
import type { Role } from '../../types'

const TABS = [
  { id: 'profile', label: 'Organization' },
  { id: 'team', label: 'Team & roles' },
  { id: 'security', label: 'Account security' },
] as const

type TabId = typeof TABS[number]['id']

export default function Settings() {
  const [tab, setTab] = useState<TabId>('profile')
  return (
    <div className="space-y-5">
      <PageHeader title="Settings"
        subtitle="Manage your organization profile, your team and the security of your account. Changes in this prototype are saved only in this browser." />
      <div role="tablist" aria-label="Settings sections" className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cx('cursor-pointer whitespace-nowrap border-b-2 px-4 py-3 text-[13.5px] font-bold transition',
              tab === t.id ? 'border-teal text-teal' : 'border-transparent text-muted hover:text-navy')}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'profile' && <ProfileTab />}
      {tab === 'team' && <TeamTab />}
      {tab === 'security' && <SecurityTab />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Organization                                                        */
/* ------------------------------------------------------------------ */

function ProfileTab() {
  const { org, canEdit, updateOrgProfile, toast } = useApp()
  const [form, setForm] = useState({
    name: org?.name ?? '', industry: org?.industry ?? '', location: org?.location ?? '', website: org?.website ?? '',
    address: org?.address ?? '', description: org?.description ?? '',
    contactName: org?.contactName ?? '', contactEmail: org?.contactEmail ?? '', contactPhone: org?.contactPhone ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  if (!org) return null

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
  }

  function save(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (form.name.trim().length < 2) found.name = 'Enter your organization name.'
    if (form.location.trim().length < 2) found.location = 'Enter your city and country.'
    if (form.contactName.trim().length < 2) found.contactName = 'Enter a contact name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.contactEmail.trim())) found.contactEmail = 'Enter a valid email address.'
    setErrors(found)
    if (Object.keys(found).length) return
    updateOrgProfile({ ...form })
    toast('Organization profile saved.', 'success')
  }

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      {!canEdit && (
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-info-soft px-4 py-3 text-[13px] leading-5 text-info">
          <LockKeyhole size={16} className="mt-0.5 shrink-0" aria-hidden />
          <p>Your role is read-only (Security Viewer). Ask an organization owner or administrator to change these settings.</p>
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-5">
        <section className="card p-5 sm:p-6 xl:col-span-3">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal"><Building2 size={18} aria-hidden /></span>
            <div>
              <h2 className="text-[15px] font-bold text-navy">Organization profile</h2>
              <p className="mt-0.5 text-xs leading-5 text-muted">Shown on reports and used to identify your workspace.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Organization name" htmlFor="set-name" error={errors.name} required>
              <input id="set-name" className="field" value={form.name} disabled={!canEdit} aria-invalid={!!errors.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field label="Industry" htmlFor="set-industry">
              <select id="set-industry" className="field" value={form.industry} disabled={!canEdit} onChange={(e) => set('industry', e.target.value)}>
                {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </Field>
            <Field label="Location" htmlFor="set-location" error={errors.location} required>
              <input id="set-location" className="field" value={form.location} disabled={!canEdit} aria-invalid={!!errors.location} onChange={(e) => set('location', e.target.value)} />
            </Field>
            <Field label="Website" htmlFor="set-website">
              <input id="set-website" className="field" value={form.website} disabled={!canEdit} onChange={(e) => set('website', e.target.value)} />
            </Field>
            <Field label="Address" htmlFor="set-address" className="sm:col-span-2">
              <input id="set-address" className="field" value={form.address} disabled={!canEdit} onChange={(e) => set('address', e.target.value)} />
            </Field>
            <Field label="Short description" htmlFor="set-desc" hint="One line about what your organization does." className="sm:col-span-2">
              <textarea id="set-desc" rows={2} className="field" value={form.description} disabled={!canEdit} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="card p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#E4EDF4] text-navy"><ShieldCheck size={18} aria-hidden /></span>
            <div>
              <h2 className="text-[15px] font-bold text-navy">Primary security contact</h2>
              <p className="mt-0.5 text-xs leading-5 text-muted">The first person OnGuard calls for urgent security matters.</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            <Field label="Contact name" htmlFor="set-contact" error={errors.contactName} required>
              <input id="set-contact" className="field" value={form.contactName} disabled={!canEdit} aria-invalid={!!errors.contactName} onChange={(e) => set('contactName', e.target.value)} />
            </Field>
            <Field label="Contact email" htmlFor="set-email" error={errors.contactEmail} required>
              <input id="set-email" type="email" className="field" value={form.contactEmail} disabled={!canEdit} aria-invalid={!!errors.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
            </Field>
            <Field label="Contact phone" htmlFor="set-phone">
              <input id="set-phone" type="tel" className="field" value={form.contactPhone} disabled={!canEdit} onChange={(e) => set('contactPhone', e.target.value)} />
            </Field>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-4 text-[13px]">
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Plan</dt><dd className="mt-1 font-bold text-navy">{org.plan}</dd></div>
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Customer since</dt><dd className="mt-1 font-bold text-navy">{fmtDate(org.joinedAt)}</dd></div>
          </dl>
        </section>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-[12px] text-muted">Changes are saved in this browser for the demonstration.</p>
        <button type="submit" className="btn-primary" disabled={!canEdit}><Check size={16} aria-hidden />Save changes</button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Team                                                                */
/* ------------------------------------------------------------------ */

function TeamTab() {
  const { db, org, user, canEdit, inviteMember, updateMemberRole, removeMember, toast } = useApp()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', title: '', role: 'viewer' as Role })
  const [errors, setErrors] = useState<Record<string, string>>({})
  if (!org || !user) return null

  const members = db.users.filter((u) => u.orgId === org.id)

  function openInvite() {
    setForm({ name: '', email: '', title: '', role: 'viewer' })
    setErrors({})
    setInviteOpen(true)
  }

  function submitInvite(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (form.name.trim().length < 2) found.name = 'Enter the person\'s full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) found.email = 'Enter a valid email address.'
    setErrors(found)
    if (Object.keys(found).length) return
    const res = inviteMember(form)
    if (!res.ok) {
      setErrors({ email: res.error ?? 'Could not add this member.' })
      return
    }
    setInviteOpen(false)
    toast('Invitation recorded. In this demo no email is sent.', 'success')
  }

  function changeRole(memberId: string, name: string, role: Role) {
    updateMemberRole(memberId, role)
    toast(`${name} is now ${ROLE_LABEL[role]}.`, 'success')
  }

  function remove(id: string, name: string) {
    removeMember(id)
    toast(`${name} was removed from the team (demo).`, 'info')
  }

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5 sm:p-6">
          <div>
            <h2 className="text-[15px] font-bold text-navy">Team members</h2>
            <p className="mt-0.5 text-xs leading-5 text-muted">{members.length} people have access to {org.name}. Invitations are simulated in this demo.</p>
          </div>
          <button type="button" className="btn-primary btn-sm" onClick={openInvite} disabled={!canEdit}><UserPlus size={15} aria-hidden />Invite member</button>
        </div>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="border-b border-line bg-soft/70">
              <tr>
                <th scope="col" className="th">Member</th>
                <th scope="col" className="th">Title</th>
                <th scope="col" className="th">Role</th>
                <th scope="col" className="th">Status</th>
                <th scope="col" className="th"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members.map((m) => (
                <tr key={m.id} className="transition hover:bg-soft/50">
                  <td className="td">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-navy">{m.name}{m.id === user.id && <span className="ml-2 chip bg-soft text-muted">You</span>}</p>
                        <p className="mt-0.5 truncate text-[12px] text-muted">{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="td text-[13px]">{m.title}</td>
                  <td className="td">
                    {m.role === 'owner' || !canEdit ? (
                      <span className="text-[13px] font-semibold text-ink">{ROLE_LABEL[m.role]}</span>
                    ) : (
                      <select aria-label={`Role for ${m.name}`} className="field !w-auto !py-1.5 !text-[12.5px] font-semibold" value={m.role}
                        onChange={(e) => changeRole(m.id, m.name, e.target.value as Role)}>
                        <option value="admin">Administrator</option>
                        <option value="viewer">Security Viewer</option>
                      </select>
                    )}
                  </td>
                  <td className="td">
                    <StatusPill label={m.status === 'active' ? 'Active' : 'Invitation sent'} cls={m.status === 'active' ? 'bg-[#E3F3EC] text-[#17694A]' : 'bg-med-soft text-med'} dot />
                  </td>
                  <td className="td text-right">
                    {canEdit && m.role !== 'owner' && m.id !== user.id && (
                      <button type="button" onClick={() => remove(m.id, m.name)} aria-label={`Remove ${m.name}`}
                        className="rounded-lg p-2 text-muted transition hover:bg-crit-soft hover:text-crit">
                        <Trash2 size={15} aria-hidden />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-[16px] font-extrabold">Roles and permissions</h2>
        <p className="mt-1 text-sm text-muted">Each person in your organization has one role. You can change a role at any time.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {ROLE_INFO.map((r) => {
            const mine = user.role === r.role
            return (
              <article key={r.role} className={cx('card p-5', mine && 'border-teal/50 ring-1 ring-teal/40')}>
                <div className="flex items-start justify-between gap-2">
                  <span className="grid size-9 place-items-center rounded-[10px] bg-soft text-navy"><ShieldCheck size={17} aria-hidden /></span>
                  {mine && <span className="chip bg-teal-100 text-teal">Your role</span>}
                </div>
                <h3 className="mt-3.5 text-[15px] font-bold">{r.label}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted">{r.text}</p>
              </article>
            )
          })}
        </div>
      </section>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite a team member" width="max-w-md"
        subtitle="Add someone to your organization's workspace. In this demo the invitation is recorded locally and no email is sent."
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setInviteOpen(false)}>Cancel</button>
            <button type="submit" form="invite-form" className="btn-primary"><Plus size={16} aria-hidden />Add member</button>
          </>
        }>
        <form id="invite-form" onSubmit={submitInvite} noValidate className="space-y-4">
          <Field label="Full name" htmlFor="inv-name" error={errors.name} required>
            <input id="inv-name" className="field" value={form.name} aria-invalid={!!errors.name}
              onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors((x) => ({ ...x, name: '' })) }} />
          </Field>
          <Field label="Work email" htmlFor="inv-email" error={errors.email} required>
            <input id="inv-email" type="email" className="field" placeholder="name@company.com" value={form.email} aria-invalid={!!errors.email}
              onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); setErrors((x) => ({ ...x, email: '' })) }} />
          </Field>
          <Field label="Job title" htmlFor="inv-title" hint="Optional. For example: Systems Administrator.">
            <input id="inv-title" className="field" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </Field>
          <Field label="Role" htmlFor="inv-role" required>
            <select id="inv-role" className="field" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
              <option value="viewer">Security Viewer — read-only access</option>
              <option value="admin">Administrator — manage assets, findings and team</option>
            </select>
          </Field>
        </form>
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Account security                                                    */
/* ------------------------------------------------------------------ */

function SecurityTab() {
  const { user, changePassword, toast } = useApp()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)
  if (!user) return null

  function submit(e: FormEvent) {
    e.preventDefault()
    setDone(false)
    const found: Record<string, string> = {}
    if (!current) found.current = 'Enter your current password.'
    if (next.length < 10) found.next = 'Use at least 10 characters.'
    else if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) found.next = 'Include at least one letter and one number.'
    else if (next === current) found.next = 'Choose a password that is different from your current one.'
    if (confirm !== next) found.confirm = 'Passwords do not match.'
    setErrors(found)
    if (Object.keys(found).length) return
    const res = changePassword(current, next)
    if (!res.ok) {
      setErrors({ current: res.error ?? 'The current password is not correct.' })
      return
    }
    setCurrent('')
    setNext('')
    setConfirm('')
    setDone(true)
    toast('Password changed in this demo.', 'success')
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={submit} noValidate className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal"><KeyRound size={18} aria-hidden /></span>
            <div>
              <h2 className="text-[15px] font-bold text-navy">Change password</h2>
              <p className="mt-0.5 text-xs leading-5 text-muted">Use at least 10 characters with a letter and a number.</p>
            </div>
          </div>

          {done && (
            <div role="status" className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#CDE7DB] bg-[#F3FAF6] px-4 py-3 text-[13px] leading-5 text-[#17694A]">
              <CircleCheck size={16} className="mt-0.5 shrink-0" aria-hidden />
              <p><strong className="font-bold">Password updated in this demo.</strong> Your new password works for this browser session. Use &ldquo;Reset demo data&rdquo; to restore Demo123!.</p>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <Field label="Current password" htmlFor="pw-current" error={errors.current} required>
              <input id="pw-current" type="password" autoComplete="current-password" className="field" value={current} aria-invalid={!!errors.current}
                onChange={(e) => { setCurrent(e.target.value); setErrors((x) => ({ ...x, current: '' })) }} />
            </Field>
            <Field label="New password" htmlFor="pw-next" error={errors.next} required>
              <input id="pw-next" type="password" autoComplete="new-password" className="field" value={next} aria-invalid={!!errors.next}
                onChange={(e) => { setNext(e.target.value); setErrors((x) => ({ ...x, next: '' })) }} />
            </Field>
            <Field label="Confirm new password" htmlFor="pw-confirm" error={errors.confirm} required>
              <input id="pw-confirm" type="password" autoComplete="new-password" className="field" value={confirm} aria-invalid={!!errors.confirm}
                onChange={(e) => { setConfirm(e.target.value); setErrors((x) => ({ ...x, confirm: '' })) }} />
            </Field>
          </div>
          <button type="submit" className="btn-primary mt-6"><KeyRound size={15} aria-hidden />Update password</button>
        </form>

        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="text-[15px] font-bold text-navy">Active sessions</h2>
            <p className="mt-0.5 text-xs leading-5 text-muted">Where your account is signed in right now.</p>
            <ul className="mt-4 divide-y divide-line">
              <li className="flex items-center gap-3 py-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-soft text-navy"><LockKeyhole size={16} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-bold text-navy">This browser <span className="ml-1.5 chip bg-[#E3F3EC] text-[#17694A]">Current</span></p>
                  <p className="mt-0.5 text-[12px] text-muted">Addis Ababa, Ethiopia · Demo authentication</p>
                </div>
              </li>
            </ul>
            <button type="button" className="btn-outline btn-sm mt-3"
              onClick={() => toast('Demo: other sessions would be signed out. This browser stays signed in.', 'info')}>
              Sign out of all sessions (demo)
            </button>
          </section>

          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-crit-soft text-crit"><ShieldAlert size={17} aria-hidden /></span>
              <div>
                <h2 className="text-[14px] font-bold text-navy">About security in this prototype</h2>
                <p className="mt-1.5 text-[13px] leading-6 text-muted">
                  Sign-in here is a demonstration. Accounts and passwords are kept in your browser&apos;s local storage and are not protected like a production service. Do not reuse a real password.
                </p>
                <p className="mt-2 text-[13px] leading-6 text-muted">
                  The production platform is planned to use server-side sessions, multi-factor authentication, role-based access control, full audit logging and strict separation between customer organizations.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <InfoNote>Password changes apply only to this demonstration workspace in this browser.</InfoNote>
    </div>
  )
}
