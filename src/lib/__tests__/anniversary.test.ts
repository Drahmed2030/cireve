import { describe, it, expect } from 'vitest'
import { buildIcs, careMessage, firstAnniversary, foldLine, occasionDateOf, planFor, reminderDate } from '../anniversary'
import { ALL_IDS } from '../../schemas/templates'

describe('anniversary date math', () => {
  it('schedules the reminder 10 days before the 1st anniversary', () => {
    expect(firstAnniversary('2026-06-15')).toBe('2027-06-15')
    expect(reminderDate('2026-06-15')).toBe('2027-06-05')
  })
  it('crosses month and year boundaries', () => {
    expect(reminderDate('2026-01-05')).toBe('2026-12-26')
    expect(reminderDate('2026-03-05')).toBe('2027-02-23')
  })
  it('is leap-year safe', () => {
    expect(firstAnniversary('2024-02-29')).toBe('2025-02-28')
    expect(reminderDate('2024-02-29')).toBe('2025-02-18')
    // anniversary falls in a leap year: 2027-03-05 → 2028-03-05, 10 days earlier spans 29 Feb
    expect(reminderDate('2027-03-05')).toBe('2028-02-24')
    expect(reminderDate('2027-03-08')).toBe('2028-02-27')
    expect(reminderDate('2027-03-10')).toBe('2028-02-29')
  })
  it('rejects invalid dates', () => {
    expect(firstAnniversary('nope')).toBeNull()
    expect(firstAnniversary('2026-02-30')).toBeNull()
  })
  it('uses event date, else issued date as fallback', () => {
    const iat = Date.UTC(2026, 4, 1, 12)
    expect(occasionDateOf({ data: { eventDate: '2026-09-09' }, iat })).toBe('2026-09-09')
    expect(occasionDateOf({ data: {}, iat })).toBe('2026-05-01')
    expect(occasionDateOf({ data: { eventDate: '2026-09-09' }, iat }, '2026-10-10')).toBe('2026-10-10')
  })
})

describe('care messages', () => {
  it('has a bilingual message for every category', () => {
    for (const id of ALL_IDS) {
      const m = careMessage(id)
      expect(m.body.en.length).toBeGreaterThan(10)
      expect(m.body.ar).toMatch(/[\u0600-\u06ff]/)
    }
  })
})

describe('.ics output (RFC 5545)', () => {
  const plan = planFor({ t: 'jewelry', data: { eventDate: '2026-06-15' }, iat: 0 })!
  for (const lang of ['en', 'ar'] as const) {
    it(`is valid in ${lang}`, () => {
      const ics = buildIcs({ plan, lang, maison: 'Maison Aurelia; Riyadh, KSA', uid: 'abc123', now: new Date('2026-01-01T00:00:00Z') })
      for (const k of ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'SUMMARY:', 'DTSTART;VALUE=DATE:20270605', 'DTEND;VALUE=DATE:20270606', 'DTSTAMP:20260101T000000Z', 'END:VEVENT', 'END:VCALENDAR']) expect(ics).toContain(k)
      expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
      expect(ics).not.toMatch(/[^\r]\n/)
      expect(ics).toContain('\\;')
      const enc = new TextEncoder()
      for (const line of ics.split('\r\n')) expect(enc.encode(line).length).toBeLessThanOrEqual(75)
      // unfolded text carries the localized message
      expect(ics.replace(/\r\n /g, '')).toContain(plan.message.body[lang].replace(/,/g, '\\,'))
    })
  }
  it('folds long lines on character boundaries', () => {
    const f = foldLine('X:' + 'ع'.repeat(100))
    expect(f.replace(/\r\n /g, '')).toBe('X:' + 'ع'.repeat(100))
  })
})
