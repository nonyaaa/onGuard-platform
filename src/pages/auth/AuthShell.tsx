import type { ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Logo, ScoreRing } from '../../components/ui'

/** Split-screen shell for sign-in, registration and password pages. */
export default function AuthShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#102C43_0%,#0C2539_55%,#0B3540_100%)] p-12 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between xl:p-14">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-[#087E8B]/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-20 size-[360px] rounded-full bg-[#1D5E86]/30 blur-3xl" />
        <div aria-hidden className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '46px 46px',
            maskImage: 'radial-gradient(ellipse at 30% 25%, black, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 30% 25%, black, transparent 72%)',
          }} />

        <div className="relative">
          <Logo inverse caption="Security Platform" />
        </div>

        <div className="relative my-10 max-w-lg">
          <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#6ECBD4]">Your business. Our watch.</p>
          <h1 className="mt-4 text-[38px] font-extrabold leading-[1.12] !text-white xl:text-[42px]">
            Enterprise-grade cybersecurity.<br />
            <span className="text-[#8FD8DF]">Accessible to every business.</span>
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-[#B9D3E4]">
            Continuous monitoring, clear findings and expert support — in one calm workspace for your team.
          </p>

          {/* Decorative product preview */}
          <div className="mt-10 rounded-2xl border border-white/12 bg-white/[0.07] p-5 backdrop-blur-md" aria-hidden="true">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8FB0C7]">Security posture</p>
                <p className="mt-1 text-[15px] font-bold text-white">Abyssinia Grand Hotel</p>
                <p className="mt-0.5 text-[11.5px] text-[#9DBBD0]">Professional plan · 4 assets monitored</p>
              </div>
              <div className="rounded-full bg-white p-1.5 shadow-lg shadow-black/20">
                <ScoreRing score={87} size={86} />
              </div>
            </div>
            <div className="mt-5 flex items-end gap-1.5" >
              {[38, 52, 44, 66, 58, 74, 61, 82, 70, 92, 78, 86].map((h, i) => (
                <span key={i} className="flex-1 rounded-t-[4px] bg-[linear-gradient(180deg,#4FB8C3,#087E8B)]" style={{ height: `${h * 0.62}px`, opacity: 0.55 + (i % 3) * 0.15 }} />
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0A1F30]/70 px-3 py-2.5">
              <span className="size-2 rounded-full bg-[#F08A6C]" />
              <p className="text-[11.5px] font-medium text-[#C9DDEB]">Exposed administrative endpoint · Main Application Server</p>
            </div>
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-[11.5px] font-medium text-[#7E9BB2]">
          <ShieldCheck size={14} aria-hidden />
          Demonstration prototype · All data shown is simulated
        </div>
      </section>

      {/* Form panel */}
      <section className="relative flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between px-5 pt-6 sm:px-8 lg:hidden">
          <Logo />
          <span className="rounded-full border border-line bg-soft px-2.5 py-1 text-[10.5px] font-bold text-muted">Prototype</span>
        </header>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[430px]">{children}</div>
        </div>
        <footer className="px-5 pb-6 text-center text-[11.5px] leading-5 text-muted sm:px-8">
          {footer ?? 'OnGuard Cybersecurity Technologies · Demonstration prototype. Data is simulated and sign-in is not production-secure.'}
        </footer>
      </section>
    </div>
  )
}
