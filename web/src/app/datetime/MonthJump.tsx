import { useState } from 'react'
import { monthName } from '../../lib/dates'
import { t } from '../../lib/i18n'
import { Button, IconButton } from '../../ui'

export default function MonthJump({ month, go, close }: { month: string; go: (day: string) => void; close: () => void }) {
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const [years, setYears] = useState(false)
  const base = Math.max(1000, Math.min(9988, Math.floor(year / 10) * 10))
  const step = years ? 10 : 1
  return (
    <div data-month-jump className="space-y-2" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}>
      <div className="flex items-center justify-between">
        <IconButton icon="chevron-left" label={t('Previous year')} disabled={year - step < 1000} onClick={() => setYear(year - step)} />
        <Button variant="ghost" aria-label={t('Year')} aria-pressed={years} onClick={() => setYears(!years)}>
          {years ? base + ' – ' + (base + 11) : year}
        </Button>
        <IconButton icon="chevron-right" label={t('Next year')} disabled={year + step > 9999} onClick={() => setYear(year + step)} />
      </div>
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: 12 }, (_, i) => {
          const day = year + '-' + String(i + 1).padStart(2, '0') + '-01'
          const active = years ? base + i === year : month === day
          return <Button key={i} variant={active ? 'primary' : 'ghost'} size="sm" className="min-h-11"
            onClick={() => { if (years) { setYear(base + i); setYears(false) } else go(day) }}>
            {years ? base + i : monthName(day, 'short')}
          </Button>
        })}
      </div>
      <Button variant="ghost" size="sm" onClick={close}>{t('Cancel')}</Button>
    </div>
  )
}
