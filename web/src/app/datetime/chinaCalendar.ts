import { addDaysISO, daysBetweenISO } from '../../lib/dates'
import { calendarYears } from './lunarYears'

// State Council notices (国办发明电〔2025〕7号 and 国办发明电〔2026〕10号).
// https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202511/t20251104_4258838.html
// https://www.forestry.gov.cn/lyj/1/szxx/20261105/695102.html
// A break starts on MMDD, lasts N days and can have make-up workdays outside it.
type Break = [name: string, start: string, days: number, ...work: string[]]
const schedules: Record<string, Break[]> = {
  2026: [
    ['元旦', '0101', 3, '0104'],
    ['春节', '0215', 9, '0214', '0228'],
    ['清明节', '0404', 3],
    ['劳动节', '0501', 5, '0509'],
    ['端午节', '0619', 3],
    ['中秋节', '0925', 3],
    ['国庆节', '1001', 7, '0920', '1010'],
  ],
  2027: [
    ['元旦', '0101', 3],
    ['春节', '0205', 9, '0131', '0214'],
    ['清明节', '0403', 3],
    ['劳动节', '0501', 5, '0508'],
    ['端午节', '0609', 1],
    ['中秋节', '0915', 1],
    ['国庆节', '1001', 7, '0926', '1009'],
  ],
}

const marks = new Map<string, { badge: string; label: string; color: string }>()
for (const [year, breaks] of Object.entries(schedules)) {
  const iso = (d: string) => year + '-' + d.slice(0, 2) + '-' + d.slice(2)
  for (const [name, start, length, ...work] of breaks) {
    for (let i = 0; i < length; i++) {
      marks.set(addDaysISO(iso(start), i), { badge: '休', label: name + '放假', color: 'text-danger' })
    }
    for (const d of work) marks.set(iso(d), { badge: '班', label: name + '调休补班', color: 'text-muted' })
  }
}

const terms = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ')
const months = '正 二 三 四 五 六 七 八 九 十 冬 腊'.split(' ')
const days = '初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十'.split(' ')
const solar: Record<number, string> = {
  101: '元旦', 214: '情人节', 308: '妇女节', 312: '植树节', 401: '愚人节',
  501: '劳动节', 504: '青年节', 601: '儿童节', 701: '建党节', 801: '建军节',
  910: '教师节', 1001: '国庆节', 1224: '平安夜', 1225: '圣诞节',
}
const lunar: Record<number, string> = {
  101: '春节', 115: '元宵节', 202: '龙抬头', 505: '端午节', 707: '七夕',
  715: '中元节', 815: '中秋节', 909: '重阳节', 1208: '腊八节',
}

export function chinaDay(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const data = calendarYears[year]
  const mark = marks.get(date)
  let festival = solar[month * 100 + day]
  const sunday = new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 0
  if (sunday && month === 5 && day >= 8 && day <= 14) festival = '母亲节'
  if (sunday && month === 6 && day >= 15 && day <= 21) festival = '父亲节'
  if (!data && !festival && !mark) return
  let term = '', traditional = '', short = '', lunarFestival = ''
  if (data) {
    const [starts, solarDays] = data
    const offset = daysBetweenISO(year + '-01-01', date)
    const [first, m] = starts.findLast(([start]) => start <= offset)!
    const index = offset - first
    const name = (m < 0 ? '闰' : '') + months[Math.abs(m) - 1] + '月'
    traditional = name + days[index]
    short = index === 0 ? name : days[index]
    lunarFestival = m === 12 && starts.some(([start, n]) => start === offset + 1 && n === 1)
      ? '除夕' : lunar[m * 100 + index + 1]
    const i = (month - 1) * 2 + Number(day > 15)
    if (solarDays[i] === day) term = terms[i]
  }
  const text = lunarFestival || festival || term || short
  return {
    text, badge: mark?.badge, color: mark?.color,
    tone: lunarFestival || festival ? 'text-danger' : term ? 'text-accent' : 'text-muted',
    label: [traditional, lunarFestival, festival, term, mark?.label].filter(Boolean).join(' · '),
  }
}
