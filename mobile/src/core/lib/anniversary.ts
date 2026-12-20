import type { CardBody, L, TemplateId } from './types'

/** Days before the 1st anniversary on which the care reminder is scheduled. */
export const REMINDER_LEAD_DAYS = 10

const pad = (n: number) => String(n).padStart(2, '0')
const toIso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
const parseIso = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return null
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return Number.isNaN(d.getTime()) || d.getUTCMonth() !== +m[2] - 1 ? null : d
}

/** Same calendar day one year later (YYYY-MM-DD). 29 Feb falls back to 28 Feb in non-leap years. */
export function firstAnniversary(iso: string): string | null {
  const d = parseIso(iso)
  if (!d) return null
  const y = d.getUTCFullYear() + 1
  const m = d.getUTCMonth()
  let day = d.getUTCDate()
  if (m === 1 && day === 29 && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) day = 28
  return toIso(new Date(Date.UTC(y, m, day)))
}

/** Reminder date: `leadDays` before the 1st anniversary. Pure UTC calendar math — DST/timezone safe. */
export function reminderDate(iso: string, leadDays = REMINDER_LEAD_DAYS): string | null {
  const a = firstAnniversary(iso)
  const d = a && parseIso(a)
  if (!d) return null
  d.setUTCDate(d.getUTCDate() - leadDays)
  return toIso(d)
}

/** The occasion/wedding date of a card, falling back to its issued date. */
export function occasionDateOf(body: Pick<CardBody, 'data' | 'iat'>, override?: string): string {
  if (override && parseIso(override)) return override
  for (const k of ['eventDate', 'pickupDate']) {
    const v = body.data[k]
    if (typeof v === 'string' && parseIso(v)) return v.slice(0, 10)
  }
  return toIso(new Date(body.iat))
}

export interface CareMessage { title: L; body: L }

const MSG: Record<TemplateId, L> = {
  jewelry: { en: 'Complimentary ultrasonic polish & clasp inspection before your 1st anniversary.', ar: 'تلميع مجاني بالموجات فوق الصوتية وفحص للأقفال قبل ذكراكِ السنوية الأولى.' },
  perfume: { en: 'Refill your signature wedding scent from your saved formula before your anniversary.', ar: 'أعيدي تعبئة عطر زفافكِ الخاص من تركيبتكِ المحفوظة قبل ذكراكِ السنوية.' },
  salon: { en: 'Anniversary gloss & care ritual at your salon.', ar: 'طقس لمعان وعناية بمناسبة الذكرى السنوية في صالونكِ.' },
  couture: { en: 'Garment preservation & steaming check.', ar: 'فحص حفظ الثوب وتبخيره.' },
  suits: { en: 'Garment preservation & steaming check.', ar: 'فحص حفظ البدلة وتبخيرها.' },
  limousine: { en: 'Anniversary celebration & timepiece care check.', ar: 'احتفال بالذكرى السنوية وفحص للعناية بالساعة.' },
  accessories: { en: 'Anniversary celebration & timepiece care check.', ar: 'احتفال بالذكرى السنوية وفحص للعناية بالساعة.' },
}

export function careMessage(t: TemplateId): CareMessage {
  return { title: { en: '1st Anniversary Care', ar: 'عناية الذكرى السنوية الأولى' }, body: MSG[t] }
}

export interface AnniversaryPlan {
  occasion: string
  anniversary: string
  reminder: string
  message: CareMessage
}

export function planFor(body: Pick<CardBody, 't' | 'data' | 'iat'>, override?: string): AnniversaryPlan | null {
  const occasion = occasionDateOf(body, override)
  const anniversary = firstAnniversary(occasion)
  const reminder = reminderDate(occasion)
  if (!anniversary || !reminder) return null
  return { occasion, anniversary, reminder, message: careMessage(body.t) }
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** RFC 5545 §3.1: fold content lines longer than 75 octets (UTF-8 aware), continuation lines start with a space. */
export function foldLine(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const out: string[] = []
  let cur = ''
  let bytes = 0
  let limit = 75
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (bytes + n > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75 }
    cur += ch
    bytes += n
  }
  out.push(cur)
  return out.join('\r\n')
}

const compact = (iso: string) => iso.replace(/-/g, '')
const nextDay = (iso: string) => { const d = parseIso(iso)!; d.setUTCDate(d.getUTCDate() + 1); return toIso(d) }

/** Build a valid RFC 5545 all-day VEVENT calendar (Apple Calendar / Google Calendar compatible). */
export function buildIcs(opts: { plan: AnniversaryPlan; lang: 'en' | 'ar'; maison: string; uid: string; now?: Date }): string {
  const { plan, lang, maison, uid } = opts
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const summary = `${plan.message.title[lang]} — ${maison}`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CIREVE//Anniversary Care Memory//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid.replace(/[^A-Za-z0-9-]/g, '')}@cireve.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(plan.reminder)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(plan.reminder))}`,
    `SUMMARY:${esc(summary)}`,
    `DESCRIPTION:${esc(plan.message.body[lang])}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(summary)}`,
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(foldLine).join('\r\n') + '\r\n'
}

/** Client-side download of the .ics file (no server, no PII). */
export function downloadIcs(ics: string, filename: string) {
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
