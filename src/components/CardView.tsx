import { forwardRef } from 'react'
import { BadgeCheck, ShieldAlert, Lock } from 'lucide-react'
import { usePrefs } from '../i18n'
import { TEMPLATES, type FieldDef } from '../schemas/templates'
import type { SignedCard } from '../lib/types'
import TemplateIcon from './TemplateIcon'

export function SealBadge({ verified, name, fp }: { verified: boolean; name: string; fp: string }) {
  const { t } = usePrefs()
  return verified ? (
    <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 seal-glow sheen" style={{ background: '#3F5A4B', color: '#fff' }}>
      <BadgeCheck className="w-4 h-4" />
      <span className="text-sm font-medium">{t('Sealed by', 'مختوم من')} {name}</span>
      <span className="num text-[11px] opacity-90">{fp.slice(0, 9)}</span>
    </div>
  ) : (
    <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5" style={{ background: '#8a2b1f', color: '#fff' }}>
      <ShieldAlert className="w-4 h-4" />
      <span className="text-sm font-semibold">{t('Unverified — this card was altered', 'غير موثّق — تم تعديل هذه البطاقة')}</span>
    </div>
  )
}

const UNITS_AR: Record<string, string> = { g: 'جم', min: 'دقيقة', days: 'أيام', h: 'ساعات', months: 'شهرًا', cm: 'سم', ml: 'مل' }

function Row({ f, value, cur }: { f: FieldDef; value: string | number; cur?: string }) {
  const { l, date, money, lang } = usePrefs()
  let shown: string
  if (f.type === 'date') shown = date(String(value))
  else if (f.type === 'select') shown = l(f.options?.find((o) => o.value === String(value))?.label ?? { en: String(value), ar: String(value) })
  else if (f.percent && typeof value === 'number') shown = `${value}%`
  else if (f.financial && typeof value === 'number') shown = money(value, cur)
  else shown = String(value)
  const numeric = f.type === 'number' || f.type === 'date' || (f.type === 'select' && f.key.toLowerCase().includes('karat'))
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b" style={{ borderColor: 'var(--line)' }}>
      <dt className="text-[13px] muted shrink-0">{l(f.label)}</dt>
      <dd className={`text-end ${numeric ? 'num text-[1.05rem]' : 'text-[0.95rem] font-medium'}`}>
        {shown}
        {f.unit && typeof value === 'number' ? <span className="muted text-xs font-normal"> {lang === 'ar' ? (UNITS_AR[f.unit] ?? f.unit) : f.unit}</span> : null}
      </dd>
    </div>
  )
}

interface Props {
  card: SignedCard
  verified: boolean
  /** show the card's own approve button state (salon) */
  approved?: boolean
  onApprove?: () => void
}

/** The Maison Seal card. High-contrast surface; gold only frames, never carries numbers. */
const CardView = forwardRef<HTMLDivElement, Props>(function CardView({ card, verified, approved, onApprove }, ref) {
  const { l, t, date } = usePrefs()
  const { body } = card
  const tpl = TEMPLATES[body.t]
  const fields = tpl.fields.filter((f) => !f.vault && body.data[f.key] !== undefined)
  const cur = body.cur ?? (body.data.currency as string | undefined)
  return (
    <div ref={ref} id="print-card" className="card-surface card-flourish card-hover p-6 sm:p-8 w-full">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 muted text-xs tracking-widest uppercase">
            <TemplateIcon name={tpl.icon} className="w-4 h-4" /> {l(tpl.name)}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl mt-2 leading-tight">{body.maison.name}</h2>
          {body.maison.city && <div className="muted text-sm mt-1">{body.maison.city}</div>}
        </div>
        <img src="/icons/icon-192.png" alt="" className="w-14 h-14 rounded-full" style={{ boxShadow: '0 0 0 2px #D4AF6A, 0 0 22px rgba(232,201,136,.45)' }} />
      </div>

      <div className="mt-4"><SealBadge verified={verified} name={body.maison.name} fp={body.maison.fp} /></div>

      {body.hp && (
        <div className="mt-4 text-xs muted flex items-center gap-2"><Lock className="w-3.5 h-3.5" />{t('Shared without price — financial fields removed from this card.', 'مُشاركة بدون سعر — أُزيلت الحقول المالية من هذه البطاقة.')}</div>
      )}

      <div className="filigree mt-5" aria-hidden />
      <dl>
        {fields.map((f) => <Row key={f.key} f={f} value={body.data[f.key]} cur={cur} />)}
      </dl>

      {tpl.note && <p className="mt-4 text-xs muted italic">{l(tpl.note)}</p>}

      {body.t === 'salon' && onApprove && (
        <button className="btn btn-gold mt-5" onClick={onApprove} disabled={approved} data-html2canvas-ignore>
          <BadgeCheck className="w-4 h-4" /> {approved ? t('Approved by you', 'تمت موافقتك') : t('I approve this trial agreement', 'أوافق على اتفاقية التجربة')}
        </button>
      )}

      {body.circle && body.circle.length > 0 && (
        <div className="mt-6 pt-4 text-center" style={{ borderTop: '1px solid var(--line)' }}>
          <div className="font-display italic text-[1.05rem]">
            {t('Completing your occasion? Private consultation at', 'تُكملين مناسبتك؟ استشارة خاصة لدى')}{' '}
            {body.circle.map((p, i) => (
              <span key={i}>{i > 0 && (t(' or ', ' أو '))}<span className="not-italic font-semibold">{p.name}</span>{p.city ? `, ${p.city}` : ''}</span>
            ))}
          </div>
          <div className="text-[10px] muted tracking-widest uppercase mt-1">{t('Quiet Atelier Circle · no ads · no commission', 'دائرة التوصية الصامتة · بلا إعلانات · بلا عمولة')}</div>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between text-[11px] muted">
        <span>{t('Issued', 'صدرت')} {date(body.iat)} · <bdi dir="ltr" className="num">#{body.id}</bdi></span>
        <span>CIREVE · {card.alg}</span>
      </div>
    </div>
  )
})
export default CardView
