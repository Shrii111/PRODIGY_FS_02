import { Banknote, CalendarClock, UserCheck, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import type { EmployeeStats } from '../lib/types'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

interface Card {
  label: string
  value: string
  hint: string
  icon: LucideIcon
  tone: string
}

export default function StatCards({ stats }: { stats: EmployeeStats | null }) {
  const cards: Card[] = [
    {
      label: 'Total employees',
      value: stats ? String(stats.total) : '—',
      hint: 'records in the directory',
      icon: Users,
      tone: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Active',
      value: stats ? String(stats.active) : '—',
      hint: 'currently working',
      icon: UserCheck,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'On leave',
      value: stats ? String(stats.on_leave) : '—',
      hint: 'temporarily away',
      icon: CalendarClock,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Average salary',
      value: stats ? currency.format(stats.average_salary) : '—',
      hint: 'across all records',
      icon: Banknote,
      tone: 'bg-indigo-50 text-indigo-700',
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="card flex items-center gap-4 p-5">
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${card.tone}`}>
            <card.icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className="truncate text-2xl font-extrabold tracking-tight text-slate-900">{card.value}</p>
            <p className="text-xs text-slate-400">{card.hint}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
