import { useEffect, useState } from 'react'
import { currentLanguage } from '../../lib/i18n'

type Lookup = typeof import('./chinaCalendar').chinaDay
let cached: Lookup | undefined

/** Only the Chinese calendar needs the conversion tables. */
export function useChinaDay() {
  const chinese = currentLanguage() === 'zh'
  const [lookup, setLookup] = useState(() => cached)
  useEffect(() => {
    if (!chinese || lookup) return
    let active = true
    void import('./chinaCalendar').then(({ chinaDay }) => {
      cached = chinaDay
      if (active) setLookup(() => chinaDay)
    }).catch(() => { /* The Gregorian calendar remains usable offline. */ })
    return () => { active = false }
  }, [chinese, lookup])
  return chinese ? lookup : undefined
}
