import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Mail, Crown, EyeOff, Eye, ShieldCheck, Smartphone, Lock, HeartHandshake, PenLine } from 'lucide-react'
import { usePrefs } from '../i18n'
import { HeroSeal } from '../components/Brand'
import CardView from '../components/CardView'
import WaxEnvelope from '../components/WaxEnvelope'
import TemplateIcon from '../components/TemplateIcon'
import { TEMPLATES, OTHERS, ALL_IDS, demoData } from '../schemas/templates'
import { generateMaisonKeys, verifyCard } from '../lib/crypto'
import { buildBody, issueCard, stripPrices } from '../lib/payload'
import type { SignedCard, TemplateId } from '../lib/types'

/** Live, interactive sample: signed in-browser with a throwaway key, never stored. */
function Sample({ id }: { id: TemplateId }) {
  const { t, l } = usePrefs()
  const [card, setCard] = useState<SignedCard | null>(null)
  const [hide, setHide] = useState(false)
  const [tamper, setTamper] = useState(false)
  const [ok, setOk] = useState(true)
  const [env, setEnv] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const keys = await generateMaisonKeys()
      const name = id === 'jewelry' ? 'Maison Aurelia' : 'Maison Noor Bridal'
      const circle = id === 'jewelry' ? [{ name: 'Noor Bridal Salon', city: 'Riyadh' }] : [{ name: 'Maison Aurelia Jewels', city: 'Riyadh' }]
      const body = buildBody(id, demoData(id), { name, city: 'Riyadh', circle, currency: 'SAR' }, keys.fp)
      const c = await issueCard(keys, body)
      if (alive) setCard(c)
    })()
    return () => { alive = false }
  }, [id])

  const shown = useMemo(() => {
    if (!card) return null
    let c: SignedCard = hide ? { body: stripPrices(card.body), sig: card.body.hp ? card.sig : card.sp!, pk: card.pk, alg: card.alg } : card
    if (tamper) {
      const k = id === 'jewelry' ? 'oldWeight' : 'duration'
      c = { ...c, body: { ...c.body, data: { ...c.body.data, [k]: Number(c.body.data[k]) + 1 } } }
    }
    return c
  }, [card, hide, tamper, id])
  useEffect(() => { if (shown) verifyCard(shown).then(setOk) }, [shown])

  if (!shown) return <div className="card-surface h-96" />
  return (
    <div key={id} className="wave-in">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-sm font-semibold flex items-center gap-2"><TemplateIcon name={TEMPLATES[id].icon} /> {l(TEMPLATES[id].name)}</span>
        <span className="flex-1" />
        <button className="btn !py-1.5 !text-xs" onClick={() => setEnv((n) => n + 1)}><Mail className="w-3.5 h-3.5" /> {t('Preview Wax Envelope', 'جرّب ظرف الختم الشمعي')}</button>
        <button className="btn !py-1.5 !text-xs" onClick={() => setHide(!hide)}>{hide ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />} {hide ? t('Show price', 'إظهار السعر') : t('Hide price', 'إخفاء السعر')}</button>
        <button className="btn !py-1.5 !text-xs" onClick={() => setTamper(!tamper)}><PenLine className="w-3.5 h-3.5" /> {tamper ? t('Undo edit', 'تراجع') : t('Try altering 1 digit', 'جرّب تعديل رقم واحد')}</button>
      </div>
      {env > 0
        ? <WaxEnvelope key={env} maison={shown.body.maison} category={shown.body.t}><CardView card={shown} verified={ok} /></WaxEnvelope>
        : <CardView card={shown} verified={ok} />}
    </div>
  )
}

export default function Home() {
  const { t, l } = usePrefs()
  return (
    <>
      {/* HERO — always obsidian so the luminous gold is at its best */}
      <section className="aurora" style={{ background: '#0D0C0B', color: '#FAF8F5' }}>
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-16 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="text-xs tracking-[.35em] uppercase fade-up" style={{ color: '#D4AF6A' }}>{t('Maison Seal · Private Occasion Folio', 'ختم الدار · مجلّد المناسبة الخاص')}</div>
            <h1 className="font-display text-5xl sm:text-6xl leading-[1.05] mt-4 fade-up" style={{ ['--i' as string]: 1 }}>
              {t('Every promise,', 'كل وعدٍ،')}<br /><span className="gold-text italic">{t('sealed in gold.', 'مختومٌ بالذهب.')}</span>
            </h1>
            <p className="mt-5 text-lg max-w-lg fade-up" style={{ color: '#d8d1c6', ['--i' as string]: 2 }}>
              {t('Valuations, fittings, trials and bespoke formulas — turned into tamper-proof keepsake cards that live in a link and on her device. No server. No account. No data collected.',
                'تقييمات وبروفات وتجارب وتركيبات خاصة — تتحول إلى بطاقات تذكارية لا يمكن التلاعب بها، تعيش في رابط وعلى جهازها. بلا خادم. بلا حساب. بلا جمع بيانات.')}
            </p>
            <div className="mt-8 flex gap-3 flex-wrap fade-up" style={{ ['--i' as string]: 3 }}>
              <Link to="/studio" className="btn btn-gold">{t('Launch Maison Studio', 'ابدأ استوديو الدار')} <ArrowRight className="w-4 h-4 rtl:rotate-180" /></Link>
              <Link to="/folio" className="btn" style={{ color: '#FAF8F5' }}>{t('Open My Folio', 'افتح مجلّدي')}</Link>
              <Link to="/pricing" className="btn" style={{ color: '#D4AF6A' }}><Crown className="w-4 h-4" /> {t('Founders Circle · Membership', 'دائرة المؤسسين · الباقات')}</Link>
            </div>
          </div>
          <HeroSeal className="fade-up" />
        </div>
      </section>

      {/* DISCOVER MAISONS — category pills open the filtered directory */}
      <section className="max-w-6xl mx-auto px-4 pt-12 text-center">
        <div className="flex items-center justify-center gap-2 text-sm font-semibold"><Compass className="w-4 h-4 gold-ink" />{t('Discover curated Maisons', 'اكتشفي الدور المختارة')}</div>
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {ALL_IDS.map((id) => (
            <Link key={id} to={`/directory?cat=${id}`} className="btn !py-2 !px-4 !text-sm inline-flex items-center gap-2"><TemplateIcon name={TEMPLATES[id].icon} className="w-4 h-4" />{l(TEMPLATES[id].name)}</Link>
          ))}
        </div>
      </section>

      {/* FLAGSHIPS */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-display text-4xl">{t('Two flagship maisons. Try them live.', 'داران رئيسيتان. جرّبيهما مباشرة.')}</h2>
          <p className="mt-3" style={{ color: 'var(--muted)' }}>
            {t('These sample cards were just signed in your browser with Ed25519. Hide the price and the numbers are physically removed. Alter one digit and the seal breaks.',
              'وُقّعت هاتان البطاقتان للتو في متصفحك بـ Ed25519. أخفِ السعر فتُحذف الأرقام فعليًا. عدّل رقمًا واحدًا فينكسر الختم.')}
          </p>
        </div>
        <div className="grid lg:grid-cols-2 gap-8 mt-10">
          <div><Sample id="jewelry" />
            <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>{t('Fine Jewelry & Gold — transparent trade-in (البدل): old gold, karat, stone deduction, daily rate, making charge, VAT, net difference.', 'المجوهرات والذهب — بدل شفاف: الذهب القديم والعيار وخصم الأحجار وسعر اليوم والمصنعية والضريبة وصافي الفرق.')}</p>
          </div>
          <div><Sample id="salon" />
            <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>{t('Luxury Salon & Bridal Couture — trial agreement, fittings, and a PIN-locked formula vault that never leaves the salon.', 'الصالون والأزياء — اتفاقية التجربة والبروفات وخزنة تركيبات محمية برمز لا تغادر الصالون.')}</p>
          </div>
        </div>
      </section>

      {/* OTHER MAISONS */}
      <section className="py-14" style={{ background: 'var(--bg2)' }}>
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="font-display text-3xl text-center">{t('Other Occasion Maisons — one tap away', 'دور المناسبات الأخرى — بلمسة واحدة')}</h2>
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            {['couture', ...OTHERS].map((id, i) => {
              const tp = TEMPLATES[id as TemplateId]
              return (
                <Link key={id} to={`/studio?t=${id}`} className="panel p-5 block fade-up w-full sm:w-[calc(50%-.5rem)] lg:w-[calc(33.333%-.7rem)]" style={{ ['--i' as string]: i }}>
                  <TemplateIcon name={tp.icon} className="w-7 h-7 gold-ink" />
                  <div className="font-display text-xl mt-3">{l(tp.name)}</div>
                  <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{l(tp.tagline)}</div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* CIRCLE */}
      <section className="max-w-4xl mx-auto px-4 py-16 text-center">
        <HeartHandshake className="w-8 h-8 mx-auto gold-ink" strokeWidth={1.25} />
        <h2 className="font-display text-4xl mt-4">{t('The Quiet Atelier Circle', 'دائرة التوصية الصامتة')}</h2>
        <p className="mt-4 text-lg" style={{ color: 'var(--muted)' }}>
          {t('Each Maison may quietly invite her to one or two partner houses in its city — a whisper at the foot of the card. Zero ads. Zero marketplace. 0% commission.',
            'يمكن لكل دار أن تدعوها بهدوء إلى دار أو دارين شريكتين في مدينتها — همسة في أسفل البطاقة. بلا إعلانات. بلا سوق. عمولة 0٪.')}
        </p>
        <p className="font-display italic text-2xl mt-6">“{t('Completing your occasion? Private consultation at Noor Bridal Salon.', 'تُكملين مناسبتك؟ استشارة خاصة لدى صالون نور للعرائس.')}”</p>
      </section>

      {/* PILLARS */}
      <section className="max-w-6xl mx-auto px-4 pb-20 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          [ShieldCheck, t('Tamper-proof seal', 'ختم لا يُزوَّر'), t('Ed25519 signatures verified on her device.', 'توقيعات Ed25519 تُتحقق على جهازها.')],
          [Lock, t('Photos stay local', 'الصور تبقى محلية'), t('Trial photos and formulas never enter a link.', 'صور التجربة والتركيبات لا تدخل أي رابط.')],
          [EyeOff, t('True Hide Price', 'إخفاء حقيقي للسعر'), t('Fields are deleted from the payload, not hidden.', 'تُحذف الحقول من البيانات، لا تُخفى فقط.')],
          [Smartphone, t('One Private Folio', 'مجلّد خاص واحد'), t('Every maison’s card, one calm timeline, works offline.', 'بطاقات كل الدور في جدول هادئ واحد، يعمل دون اتصال.')],
        ].map(([I, h, p], i) => {
          const Icon = I as typeof ShieldCheck
          return (
            <div key={i} className="panel p-5"><Icon className="w-6 h-6 gold-ink" strokeWidth={1.25} /><div className="font-display text-xl mt-3">{h as string}</div><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{p as string}</p></div>
          )
        })}
      </section>
    </>
  )
}
