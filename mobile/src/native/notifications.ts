import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { planFor } from '../core/lib/anniversary'
import { TEMPLATES } from '../core/schemas/templates'
import type { CardBody, Lang } from '../core/lib/types'
import { isNative } from './platform'

export interface PlannedNotification {
  id: number
  title: string
  body: string
  at: Date
  kind: 'occasion-7d' | 'occasion-day' | 'anniversary-care' | 'test'
  cardId?: string
}

export const TEST_NOTIFICATION_ID = 900001
const ymd = /^(\d{4})-(\d{2})-(\d{2})/

/** Local calendar date at a given hour — local notifications fire in the device's own timezone. */
function localAt(iso: string, hour: number, minusDays = 0): Date | null {
  const m = ymd.exec(iso)
  if (!m) return null
  const d = new Date(+m[1], +m[2] - 1, +m[3] - minusDays, hour, 0, 0, 0)
  return Number.isNaN(d.getTime()) || new Date(+m[1], +m[2] - 1, +m[3]).getMonth() !== +m[2] - 1 ? null : d
}

/** Stable positive 31-bit id so re-scheduling the same card/kind replaces rather than duplicates. */
export function notificationId(cardId: string, kind: string): number {
  let h = 2166136261
  for (const ch of `${cardId}:${kind}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) }
  return (h >>> 0) % 2_000_000_000 + 1000
}

const L = (lang: Lang, en: string, ar: string) => (lang === 'ar' ? ar : en)

export interface CardRef { body: Pick<CardBody, 'id' | 't' | 'data' | 'iat'> & { maison: { name: string } } }

/** Occasion countdown: 7 days before (09:00) and the morning of the event (08:00). Past times are dropped. */
export function occasionNotifications(card: CardRef, eventIso: string, lang: Lang, now = new Date()): PlannedNotification[] {
  const maison = card.body.maison.name
  const cat = TEMPLATES[card.body.t].name[lang]
  const out: PlannedNotification[] = []
  const week = localAt(eventIso, 9, 7)
  const day = localAt(eventIso, 8, 0)
  if (week) out.push({
    id: notificationId(card.body.id, 'occasion-7d'), kind: 'occasion-7d', cardId: card.body.id, at: week,
    title: L(lang, 'One week to your occasion', 'أسبوع على مناسبتك'),
    body: L(lang, `${maison} · ${cat} — time for your final fitting and confirmations.`, `${maison} · ${cat} — حان وقت البروفة الأخيرة والتأكيدات.`),
  })
  if (day) out.push({
    id: notificationId(card.body.id, 'occasion-day'), kind: 'occasion-day', cardId: card.body.id, at: day,
    title: L(lang, 'Today is your occasion', 'اليوم مناسبتك'),
    body: L(lang, `${maison} wishes you a radiant day.`, `${maison} تتمنى لكِ يومًا متألقًا.`),
  })
  return out.filter((n) => n.at.getTime() > now.getTime())
}

/** 1st Anniversary & Care Ritual — 10 days before, tailored to the card category (10:00 local). */
export function anniversaryNotification(card: CardRef, lang: Lang, occasionOverride?: string, now = new Date()): PlannedNotification | null {
  const plan = planFor(card.body, occasionOverride)
  if (!plan) return null
  const at = localAt(plan.reminder, 10)
  if (!at || at.getTime() <= now.getTime()) return null
  return {
    id: notificationId(card.body.id, 'anniversary-care'), kind: 'anniversary-care', cardId: card.body.id, at,
    title: `${plan.message.title[lang]} — ${card.body.maison.name}`,
    body: plan.message.body[lang],
  }
}

/** Everything one saved card should schedule. */
export function planCardNotifications(card: CardRef, lang: Lang, occasionOverride?: string, now = new Date()): PlannedNotification[] {
  const eventIso = occasionOverride ?? (typeof card.body.data.eventDate === 'string' ? card.body.data.eventDate : undefined)
  const list = eventIso ? occasionNotifications(card, eventIso, lang, now) : []
  const ann = anniversaryNotification(card, lang, occasionOverride, now)
  if (ann) list.push(ann)
  return list.sort((a, b) => a.at.getTime() - b.at.getTime())
}

export function testNotification(lang: Lang, now = new Date(), seconds = 5): PlannedNotification {
  return {
    id: TEST_NOTIFICATION_ID, kind: 'test', at: new Date(now.getTime() + seconds * 1000),
    title: 'CIREVE', body: L(lang, 'Your private ritual reminders are working — no server involved.', 'تذكيرات طقوسك الخاصة تعمل — بلا أي خادم.'),
  }
}

export const toSchema = (n: PlannedNotification): LocalNotificationSchema => ({
  id: n.id, title: n.title, body: n.body,
  schedule: { at: n.at, allowWhileIdle: true },
  extra: { kind: n.kind, cardId: n.cardId },
})

export type PermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported'

export async function notificationPermission(): Promise<PermissionState> {
  try {
    const r = await LocalNotifications.checkPermissions()
    return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'prompt'
  } catch { return 'unsupported' }
}
export async function requestNotificationPermission(): Promise<PermissionState> {
  try {
    const r = await LocalNotifications.requestPermissions()
    return r.display === 'granted' ? 'granted' : r.display === 'denied' ? 'denied' : 'prompt'
  } catch { return 'unsupported' }
}

/** Schedules (replacing any with the same id). Returns the number scheduled. */
export async function scheduleNotifications(list: PlannedNotification[]): Promise<number> {
  if (!list.length) return 0
  if (!isNative()) throw new Error('Local notifications need the iOS or Android app')
  let perm = await notificationPermission()
  if (perm === 'prompt') perm = await requestNotificationPermission()
  if (perm !== 'granted') throw new Error('Notification permission was not granted')
  await LocalNotifications.cancel({ notifications: list.map((n) => ({ id: n.id })) })
  await LocalNotifications.schedule({ notifications: list.map(toSchema) })
  return list.length
}

export async function pendingNotificationIds(): Promise<number[]> {
  try { return (await LocalNotifications.getPending()).notifications.map((n) => n.id) } catch { return [] }
}
export async function cancelNotifications(ids: number[]): Promise<void> {
  try { await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) }) } catch { /* nothing pending */ }
}
