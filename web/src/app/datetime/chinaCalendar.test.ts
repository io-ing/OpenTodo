import { describe, expect, it } from 'vitest'
import { chinaDay } from './chinaCalendar'
import { calendarYears } from './lunarYears'

describe('Chinese calendar', () => {
  it('separates a break, lunar festival, solar term and work day', () => {
    expect(chinaDay('2027-02-04')?.text).toBe('立春')
    expect(chinaDay('2027-02-05')).toMatchObject({ text: '除夕', badge: '休' })
    expect(chinaDay('2027-02-06')).toMatchObject({ text: '春节', badge: '休' })
    expect(chinaDay('2027-02-06')?.label).toContain('正月初一')
    expect(chinaDay('2027-02-07')?.text).toBe('初二')
    expect(chinaDay('2027-02-14')).toMatchObject({ text: '情人节', badge: '班' })
    expect(chinaDay('2027-02-20')?.text).toBe('元宵节')
    expect(chinaDay('2027-03-08')?.label).toContain('二月初一')
    expect(chinaDay('2027-09-15')?.text).toBe('中秋节')
    expect(chinaDay('2028-06-23')?.text).toBe('闰五月')
    expect(chinaDay('2028-06-27')?.text).toBe('初五')
    expect(chinaDay('2027-05-09')?.text).toBe('母亲节')
    expect(chinaDay('2027-06-20')?.text).toBe('父亲节')
  })

  it('covers each year with valid month lengths and two solar terms per month', () => {
    for (const [key, [starts, terms]] of Object.entries(calendarYears)) {
      const year = Number(key)
      expect(starts[0][0]).toBeLessThanOrEqual(0)
      expect(terms).toHaveLength(24)
      expect(terms.every((d, i) => i % 2 ? d > 15 && d <= 24 : d >= 3 && d <= 10)).toBe(true)
      const next = calendarYears[year + 1]
      const length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
      for (let i = 1; i < starts.length; i++) expect([29, 30]).toContain(starts[i][0] - starts[i - 1][0])
      if (next) expect([0, 29, 30]).toContain(length + next[0][0][0] - starts.at(-1)![0])
    }
  })
})
