import { CalendarPlus, Sparkles } from 'lucide-react'
import { usePrefs } from '../i18n'
import { buildIcs, downloadIcs, planFor } from '../lib/anniversary'
import type { CardBody } from '../lib/types'

/** Calm "Anniversary Care Memory" strip with a client-side .ics download. */
export default function AnniversaryStrip({ body, occasion }: { body: CardBody; occasion?: string }) {
  const { t, l, lang, date } = usePrefs()
  const plan = planFor(body, occasion)
  if (!plan) return null
  const download = () =>
    downloadIcs(buildIcs({ plan, lang, maison: body.maison.name, uid: `${body.id}-anniv` }), `cireve-anniversary-${body.id}`)
  return (
    <div className="panel mt-6 p-4 flex items-center gap-4 flex-wrap" data-html2canvas-ignore>
      <Sparkles className="w-5 h-5 gold-ink shrink-0" strokeWidth={1.25} />
      <div className="flex-1 min-w-[14rem]">
        <div className="text-xs tracking-[.25em] uppercase gold-ink font-semibold">{t('Anniversary Care Memory', 'ذاكرة عناية الذكرى السنوية')}</div>
        <p className="text-sm mt-1">{l(plan.message.body)}</p>
        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
          {t('Gentle reminder on', 'تذكير لطيف في')} <span className="num whitespace-nowrap">{date(plan.reminder)}</span> · {body.maison.name}
        </p>
      </div>
      <button className="btn !py-2 !text-xs" onClick={download}><CalendarPlus className="w-4 h-4" /> {t('Add to Calendar (.ics)', 'أضيفي للتقويم')}</button>
    </div>
  )
}
