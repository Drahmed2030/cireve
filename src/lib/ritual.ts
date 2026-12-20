import { TEMPLATES } from '../schemas/templates'
import type { FolioEntry } from './vault'
import type { L, TemplateId } from './types'

export interface RitualStep {
  daysBefore: number
  label: L
  /** only shown when the folio holds a card in one of these templates (empty = always) */
  when?: TemplateId[]
}

export const RITUAL: RitualStep[] = [
  { daysBefore: 30, label: { en: 'Final gown fitting & alterations signed off', ar: 'اعتماد البروفة الأخيرة والتعديلات' }, when: ['couture', 'suits'] },
  { daysBefore: 21, label: { en: 'Begin nightly skin & hair-mask ritual', ar: 'ابدئي روتين العناية بالبشرة والشعر ليلاً' }, when: ['salon'] },
  { daysBefore: 14, label: { en: 'Gloss touch-up & colour refresh', ar: 'لمسة لمعان وتجديد اللون' }, when: ['salon'] },
  { daysBefore: 7, label: { en: 'Confirm perfume, engraving and refill', ar: 'تأكيد العطر والنقش وإعادة التعبئة' }, when: ['perfume', 'accessories'] },
  { daysBefore: 3, label: { en: 'Ultrasonic jewelry polish & pickup', ar: 'تلميع المجوهرات بالموجات فوق الصوتية والاستلام' }, when: ['jewelry'] },
  { daysBefore: 2, label: { en: 'Confirm chauffeur, route and decor', ar: 'تأكيد السائق والمسار والتنسيق' }, when: ['limousine'] },
  { daysBefore: 1, label: { en: 'Rest, hydrate, lay out every piece', ar: 'الراحة والترطيب وتجهيز كل القطع' } },
  { daysBefore: 0, label: { en: 'Your occasion — be radiant', ar: 'يوم مناسبتك — كوني متألقة' } },
]

export function daysUntil(dateIso: string, now = new Date()): number {
  const a = new Date(dateIso + 'T00:00:00')
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((a.getTime() - b.getTime()) / 86400000)
}

/** Care Ritual steps relevant to the cards the client actually holds, with days remaining. */
export function ritualFor(entries: FolioEntry[], occasionIso: string | undefined, now = new Date()) {
  if (!occasionIso) return []
  const have = new Set(entries.map((e) => e.card.body.t))
  const left = daysUntil(occasionIso, now)
  return RITUAL.filter((s) => !s.when || s.when.some((t) => have.has(t))).map((s) => ({
    ...s,
    inDays: left - s.daysBefore,
    done: left - s.daysBefore < 0,
  }))
}

/** Best guess at the occasion date from cards that carry one. */
export function guessOccasion(entries: FolioEntry[]): string | undefined {
  for (const e of entries) {
    const d = e.card.body.data.eventDate
    if (typeof d === 'string' && d) return d
  }
  return undefined
}

export const categoryOf = (t: TemplateId) => TEMPLATES[t].category
