import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ActivityPoint } from '../utils/security'
import { SEVERITY } from '../utils/security'
import type { Severity } from '../types'

interface TooltipPayloadItem { name?: string; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipPayloadItem[]; label?: string | number }) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs shadow-xl shadow-navy/10">
      <p className="mb-1.5 font-bold text-navy">{String(payload[0]?.payload?.full ?? label)}</p>
      <div className="space-y-1">
        {payload.map((p) => (
          <div key={String(p.dataKey ?? p.name)} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="size-2 rounded-full" style={{ background: p.color ?? '#087E8B' }} />{p.name}
            </span>
            <span className="tnum font-bold text-navy">{p.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const axisTick = { fontSize: 11, fill: '#6B7E90', fontWeight: 500 }

/** Seven (or more) day monitoring activity: events processed and alerts raised. */
export function ActivityChart({ data, height = 240 }: { data: ActivityPoint[]; height?: number }) {
  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="gradEvents" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#087E8B" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#087E8B" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="gradAlerts" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#102C43" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#102C43" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#E7EEF4" strokeDasharray="3 4" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tick={axisTick} dy={8} />
          <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} allowDecimals={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#B9CBD9', strokeDasharray: '4 4' }} />
          <Area type="monotone" dataKey="events" name="Monitoring activity" stroke="#087E8B" strokeWidth={2.4} fill="url(#gradEvents)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
          <Area type="monotone" dataKey="alerts" name="Security alerts" stroke="#102C43" strokeWidth={1.8} strokeDasharray="5 4" fill="url(#gradAlerts)" activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Stacked alerts by severity. Used on the operations overview. */
export function SeverityStackChart({ data, height = 250 }: { data: ActivityPoint[]; height?: number }) {
  const keys: Severity[] = ['critical', 'high', 'medium', 'low']
  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 6, left: -20, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="#E7EEF4" strokeDasharray="3 4" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tick={axisTick} dy={8} interval="preserveStartEnd" />
          <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} allowDecimals={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#EEF3F7' }} />
          {keys.map((k, i) => (
            <Bar key={k} dataKey={k} name={SEVERITY[k].label} stackId="a" fill={SEVERITY[k].hex} radius={i === keys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} maxBarSize={22} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Donut for finding severity mix. */
export function SeverityDonut({ counts, size = 170 }: { counts: Record<Severity, number>; size?: number }) {
  const order: Severity[] = ['critical', 'high', 'medium', 'low', 'info']
  const data = order.map((s) => ({ name: SEVERITY[s].label, value: counts[s], color: SEVERITY[s].hex })).filter((d) => d.value > 0)
  const total = order.reduce((sum, s) => sum + counts[s], 0)
  if (total === 0) return <div className="grid place-items-center text-xs text-muted" style={{ height: size, width: size }}>No findings</div>
  return (
    <div className="relative shrink-0" style={{ height: size, width: size }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="#fff" strokeWidth={2} startAngle={90} endAngle={-270}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum text-2xl font-extrabold leading-none text-navy">{total}</span>
        <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">findings</span>
      </div>
    </div>
  )
}

/** Compact single-series area for report trend sections. */
export function TrendArea({ data, height = 180 }: { data: ActivityPoint[]; height?: number }) {
  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="gradTrend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#087E8B" stopOpacity={0.26} />
              <stop offset="100%" stopColor="#087E8B" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#E7EEF4" strokeDasharray="3 4" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tick={axisTick} dy={8} />
          <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} allowDecimals={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#B9CBD9', strokeDasharray: '4 4' }} />
          <Area type="monotone" dataKey="events" name="Security events" stroke="#087E8B" strokeWidth={2.2} fill="url(#gradTrend)" activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
