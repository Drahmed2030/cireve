import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, ShieldAlert, Trash2, CalendarHeart, Check } from 'lucide-react'
import { usePrefs } from '../i18n'
import TemplateIcon from '../components/TemplateIcon'
import BackupPanel from '../components/BackupPanel'
import AnniversaryStrip from '../components/AnniversaryStrip'
import InstallPrompt from '../components/InstallPrompt'
import { TEMPLATES } from '../schemas/templates'
import { listFolio, removeFromFolio, getOccasionDate, setOccasionDate, type FolioEntry } from '../lib/vault'
import { encodeCard } from '../lib/payload'
import { daysUntil, guessOccasion, ritualFor } from '../lib/ritual'

const GROUPS: { key: string; en: string; ar: string }[] = [
  { key: 'jewelry', en: 'Jewelry & Gold', ar: 'المجوهرات والذهب' },
  { key: 'beauty', en: 'Beauty & Salon', ar: 'الجمال والصالون' },
  { key: 'couture', en: 'Couture', ar: 'الأزياء الراقية' },
  { key: 'menswear', en: 'Menswear', ar: 'الأزياء الرجالية' },
  { key: 'perfume', en: 'Perfumery', ar: 'العطور' },
  { key: 'transport', en: 'Chauffeur & Decor', ar: 'السائق والتنسيق' },
  { key: 'accessories', en: 'Accessories & Watches', ar: 'الإكسسوارات والساعات' },
]

export default function Folio() {
  const { t, l, date, lang } = usePrefs()
  const [items, setItems] = useState<FolioEntry[] | null>(null)
  const [occasion, setOccasion] = useState<string | undefined>()

  const load = useCallback(async () => {
    try {
      const all = await listFolio()
      setItems(all)
      setOccasion((await getOccasionDate()) ?? guessOccasion(all))
    } catch { setItems([]) }
  }, [])
  useEffect(() => { load() }, [load])

  const steps = items ? ritualFor(items, occasion) : []
  const left = occasion ? daysUntil(occasion) : null

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="font-display text-4xl sm:text-5xl gold-text leading-tight text-balance fade-up">{t('Your Private Occasion Folio', 'مجلّد مناسبتك الخاص')}</h1>
      <p className="mt-2" style={{ color: 'var(--muted)' }}>{t('Every sealed card from every Maison, kept only on this device.', 'كل بطاقة مختومة من كل دار، محفوظة على هذا الجهاز فقط.')}</p>

      <InstallPrompt active={!!items?.length} />

      {/* Care Ritual */}
      <section className="panel p-5 mt-8">
        <div className="flex items-center gap-3 flex-wrap">
          <CalendarHeart className="w-6 h-6 gold-ink" strokeWidth={1.25} />
          <h2 className="font-display text-2xl me-auto">{t('Pre-Occasion Care Ritual', 'طقوس العناية قبل المناسبة')}</h2>
          <label className="text-sm flex items-center gap-2">{t('Occasion date', 'تاريخ المناسبة')}
            <input type="date" className="input !w-auto num" value={occasion ?? ''} onChange={async (e) => { setOccasion(e.target.value); if (e.target.value) await setOccasionDate(e.target.value) }} />
          </label>
        </div>
        {left !== null && left >= 0 && (
          <div className="crisp mt-4 p-4 flex items-baseline gap-3">
            <span className="num text-5xl">{left}</span>
            <span className="text-sm">{t('days until your occasion', 'يومًا حتى مناسبتك')} · <span className="whitespace-nowrap">{date(occasion!)}</span></span>
          </div>
        )}
        {steps.length > 0 ? (
          <ol className="mt-4 space-y-2">
            {steps.map((s) => (
              <li key={s.daysBefore} className={`flex items-center gap-3 crisp px-4 py-3 ${s.done ? 'opacity-60' : ''}`}>
                {s.done ? <Check className="w-4 h-4 text-[#4E6B5C]" /> : <span className="w-2 h-2 rounded-full bg-[color:var(--gold-ink)]" />}
                <span className="flex-1 text-sm">{l(s.label)}</span>
                <span className="num text-xs">{s.daysBefore === 0 ? t('Day', 'اليوم') : `−${s.daysBefore}${lang === 'ar' ? ' ي' : 'd'}`}{!s.done && s.inDays > 0 ? ` · ${t('in', 'بعد')} ${s.inDays}` : ''}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm mt-4" style={{ color: 'var(--muted)' }}>{t('Set your occasion date to reveal your personal ritual.', 'حدّدي تاريخ مناسبتك لتظهر طقوس العناية الخاصة بك.')}</p>
        )}
      </section>

      {/* Anniversary Care Memory — one calm strip per held card */}
      {items && items.length > 0 && (
        <section className="mt-2">
          {items.map((e) => <AnniversaryStrip key={e.id} body={e.card.body} occasion={e.card.body.data.eventDate ? undefined : occasion} />)}
        </section>
      )}

      {/* Cards */}
      <section className="mt-10">
        {items && items.length === 0 && (
          <div className="panel p-10 text-center">
            <p className="font-display text-2xl">{t('Your folio is waiting for its first card.', 'مجلّدك بانتظار أول بطاقة.')}</p>
            <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{t('Open a link from any CIREVE Maison and it will be gathered here automatically.', 'افتحي رابطًا من أي دار على CIREVE وسيُجمع هنا تلقائيًا.')}</p>
            <Link to="/p" className="btn btn-gold mt-5">{t('Open a card link', 'فتح رابط بطاقة')}</Link>
          </div>
        )}
        {GROUPS.map((g) => {
          const rows = (items ?? []).filter((e) => TEMPLATES[e.card.body.t].category === g.key)
          if (!rows.length) return null
          return (
            <div key={g.key} className="mb-8">
              <h3 className="text-xs tracking-[.3em] uppercase mb-3 gold-ink font-semibold">{lang === 'ar' ? g.ar : g.en}</h3>
              <div className="space-y-3">
                {rows.map((e) => {
                  const b = e.card.body
                  const tp = TEMPLATES[b.t]
                  return (
                    <div key={e.id} className="card-surface p-4 flex items-center gap-4">
                      <TemplateIcon name={tp.icon} className="w-7 h-7 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-display text-xl truncate">{b.maison.name}</div>
                        <div className="text-xs muted">{l(tp.name)} · <span className="num whitespace-nowrap">{date(b.iat)}</span>{b.hp ? ` · ${t('price-free', 'بدون سعر')}` : ''}</div>
                      </div>
                      {e.verified
                        ? <span className="text-xs flex items-center gap-1" style={{ color: 'var(--sage-ink)' }}><BadgeCheck className="w-4 h-4" />{t('Sealed', 'مختوم')}</span>
                        : <span className="text-xs flex items-center gap-1 text-red-600"><ShieldAlert className="w-4 h-4" />{t('Altered', 'معدّل')}</span>}
                      <Link to={`/p#${encodeCard(e.card)}`} className="btn !py-1.5 !text-xs" style={{ color: 'var(--card-ink)' }}>{t('Open', 'فتح')}</Link>
                      <button aria-label="remove" className="opacity-60 hover:opacity-100" onClick={async () => { await removeFromFolio(e.id); load() }}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </section>

      <div className="mt-8"><BackupPanel scope="folio" onDone={load} /></div>
    </div>
  )
}
