import { describe, expect, it } from 'vitest'
import {
  TEST_NOTIFICATION_ID, anniversaryNotification, notificationId, occasionNotifications, planCardNotifications, testNotification, toSchema,
} from '../notifications'
import type { TemplateId } from '../../core/lib/types'

const card = (t: TemplateId, data: Record<string, string | number> = {}, id = 'abc123') =>
  ({ body: { id, t, data, iat: Date.UTC(2026, 0, 5), maison: { name: 'Maison Aurelia' } } })
const NOW = new Date(2026, 5, 1, 12, 0, 0)

describe('occasion countdown', () => {
  it('schedules 7 days before (09:00) and the morning of (08:00)', () => {
    const n = occasionNotifications(card('jewelry'), '2026-09-20', 'en', NOW)
    expect(n.map((x) => x.kind)).toEqual(['occasion-7d', 'occasion-day'])
    expect(n[0].at).toEqual(new Date(2026, 8, 13, 9, 0))
    expect(n[1].at).toEqual(new Date(2026, 8, 20, 8, 0))
    expect(n[0].body).toContain('Maison Aurelia')
  })
  it('drops reminders already in the past', () => {
    expect(occasionNotifications(card('salon'), '2026-06-05', 'en', NOW).map((x) => x.kind)).toEqual(['occasion-day'])
    expect(occasionNotifications(card('salon'), '2026-05-01', 'en', NOW)).toEqual([])
  })
  it('ignores malformed dates', () => {
    expect(occasionNotifications(card('salon'), 'soon', 'en', NOW)).toEqual([])
    expect(occasionNotifications(card('salon'), '2026-02-31', 'en', NOW)).toEqual([])
  })
  it('localises to Arabic', () => {
    expect(occasionNotifications(card('couture'), '2026-09-20', 'ar', NOW)[1].title).toBe('اليوم مناسبتك')
  })
})

describe('1st anniversary care ritual', () => {
  it('fires 10 days before the first anniversary at 10:00', () => {
    const n = anniversaryNotification(card('jewelry'), 'en', '2026-09-20', NOW)!
    expect(n.kind).toBe('anniversary-care')
    expect(n.at).toEqual(new Date(2027, 8, 10, 10, 0))
  })
  it('is tailored by category', () => {
    const body = (t: TemplateId) => anniversaryNotification(card(t), 'en', '2026-09-20', NOW)!.body
    expect(body('jewelry')).toMatch(/polish/i)
    expect(body('perfume')).toMatch(/Refill/)
    expect(body('salon')).toMatch(/gloss/i)
    expect(body('couture')).toMatch(/preservation/i)
  })
  it('handles 29 Feb weddings', () => {
    expect(anniversaryNotification(card('jewelry'), 'en', '2028-02-29', NOW)!.at).toEqual(new Date(2029, 1, 18, 10, 0))
  })
  it('returns null once the reminder date has passed', () => {
    expect(anniversaryNotification(card('jewelry'), 'en', '2024-01-01', NOW)).toBeNull()
  })
})

describe('plans & payloads', () => {
  it('orders a card\'s notifications chronologically, using the card eventDate', () => {
    const plan = planCardNotifications(card('couture', { eventDate: '2026-09-20' }), 'en', undefined, NOW)
    expect(plan.map((p) => p.kind)).toEqual(['occasion-7d', 'occasion-day', 'anniversary-care'])
    expect(plan.every((p, i) => i === 0 || plan[i - 1].at <= p.at)).toBe(true)
  })
  it('ids are stable, positive 31-bit, and unique per kind', () => {
    const a = notificationId('abc123', 'occasion-7d')
    expect(a).toBe(notificationId('abc123', 'occasion-7d'))
    expect(a).not.toBe(notificationId('abc123', 'occasion-day'))
    expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(2 ** 31)
  })
  it('builds the 5-second test notification', () => {
    const n = testNotification('en', new Date(1_000_000), 5)
    expect(n.id).toBe(TEST_NOTIFICATION_ID)
    expect(n.at.getTime()).toBe(1_005_000)
  })
  it('maps to a Capacitor schema with allowWhileIdle', () => {
    const s = toSchema(testNotification('en', new Date(0)))
    expect(s).toMatchObject({ id: TEST_NOTIFICATION_ID, title: 'CIREVE', schedule: { allowWhileIdle: true } })
    expect(s.schedule!.at).toBeInstanceOf(Date)
  })
})
