import { useState } from 'react'
import { Check, Crown, Mail, Percent, ShieldCheck, Fingerprint, Timer, Unlock } from 'lucide-react'
import { usePrefs } from '../i18n'

const EMAIL = 'ahmed@getneuraops.com'

interface Tier {
  id: string
  name: L2
  monthly: number | null
  annual: number | null
  features: L2[]
  featured?: boolean
  lead?: L2
}
type L2 = { en: string; ar: string }
const f = (en: string, ar: string): L2 => ({ en, ar })

const TIERS: Tier[] = [
  {
    id: 'atelier', name: f('Maison Atelier', 'ميزون أتيليه'), monthly: 29, annual: 290,
    features: [
      f('Unlimited Ed25519-sealed cards', 'بطاقات غير محدودة مختومة بـ Ed25519'),
      f('PIN-locked Formula Vault', 'خزنة تركيبات محمية برمز سري'),
      f('True Hide-Price sharing', 'مشاركة بإخفاء حقيقي للسعر'),
      f('Sealed Maison badge in the Directory', 'شارة «دار مختومة» في الدليل'),
      f('QR + WhatsApp + PNG/PDF export', 'QR وواتساب وتصدير PNG/PDF'),
    ],
  },
  {
    id: 'signature', name: f('Maison Signature', 'ميزون سيغنتشر'), monthly: 79, annual: 790, featured: true,
    lead: f('Everything in Atelier, plus', 'كل ما في أتيليه، إضافةً إلى'),
    features: [
      f('Quiet Atelier Circle — link up to 3 curated partner Maisons', 'دائرة الأتيليه الصامتة — اربطي حتى 3 دور شريكة مختارة'),
      f('Custom Wax-Seal Gift Envelope', 'ظرف هدية بختم شمعي مخصّص'),
      f('Anniversary & Refill Care Reminders', 'تذكيرات عناية الذكرى السنوية وإعادة التعبئة'),
      f('Native Maison App for up to 3 boutique devices', 'تطبيق الدار لما يصل إلى 3 أجهزة في البوتيك'),
    ],
  },
  {
    id: 'group', name: f('Maison Group', 'ميزون جروب'), monthly: 199, annual: null,
    features: [
      f('Multi-branch luxury houses — Riyadh, Jeddah, Dubai, Europe', 'دور فاخرة متعددة الفروع — الرياض وجدة ودبي وأوروبا'),
      f('Bespoke brand typography & accent', 'خطوط وألوان هوية مصمّمة خصيصاً'),
      f('Dedicated partner-circle coordination', 'تنسيق مخصّص لدائرة الشركاء'),
    ],
  },
]

export default function Pricing() {
  const { t, l, lang } = usePrefs()
  const [annual, setAnnual] = useState(false)

  const request = (tier: Tier, founders = false) => {
    const name = tier.name.en
    const subject = `${founders ? 'Founders Circle request' : 'Membership request'} — ${name} (${annual ? 'Annual' : 'Monthly'}, ${lang === 'ar' ? 'Arabic' : 'English'})`
    const body = [
      'Hello,', '',
      `I would like to request ${founders ? 'Founders Circle access for ' : ''}${name} (${annual ? 'annual' : 'monthly'} billing).`,
      `Preferred language: ${lang === 'ar' ? 'Arabic (العربية)' : 'English'}`, '',
      'Maison name:', 'City:', '',
    ].join('\n')
    return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  const price = (tier: Tier) => {
    if (annual) return tier.annual ? { v: `$${tier.annual}`, per: t('/yr', '/سنة') } : { v: t('Custom', 'مخصّص'), per: t('Annual', 'سنوي') }
    return { v: `$${tier.monthly}`, per: t('/mo', '/شهر') }
  }

  const assurance = [
    [Percent, t('0% Commission', 'عمولة 0٪')],
    [ShieldCheck, t('True Zero-PII', 'صفر بيانات شخصية فعلاً')],
    [Fingerprint, t('Cryptographic Ed25519 Seal', 'ختم تشفيري Ed25519')],
    [Timer, t('20-Second Card Issue', 'إصدار بطاقة في 20 ثانية')],
    [Unlock, t('No Lock-In', 'بلا التزام')],
  ] as const

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Founders Circle */}
      <div className="gold-frame fade-up">
        <div className="inner text-center px-6 py-8" style={{ background: '#0D0C0B', color: '#FAF8F5' }}>
          <Crown className="w-7 h-7 mx-auto" style={{ color: '#D4AF6A' }} strokeWidth={1.25} />
          <div className="text-xs tracking-[.35em] uppercase mt-3" style={{ color: '#D4AF6A' }}>{t('Founders Circle', 'دائرة المؤسسين')}</div>
          <h1 className="font-display text-3xl sm:text-4xl mt-2 text-balance">
            {t('Limited to the first 20 Maisons', 'مقتصرة على أول 20 داراً')}
          </h1>
          <p className="mt-3 text-lg" style={{ color: '#d8d1c6' }}>
            {t('90 days complimentary + 50% lifetime rate lock', '90 يوماً مجاناً + تثبيت 50٪ من السعر مدى الحياة')}
          </p>
        </div>
      </div>

      <div className="text-center mt-12">
        <h2 className="font-display text-4xl gold-text">{t('Membership', 'الباقات')}</h2>
        <p className="mt-2" style={{ color: 'var(--muted)' }}>{t('Three curated tiers for the houses that seal every promise.', 'ثلاث باقات مختارة للدور التي تختم كل وعد.')}</p>
        <div role="group" aria-label={t('Billing period', 'مدة الاشتراك')} className="inline-flex mt-6 p-1 rounded-full" style={{ border: '1px solid var(--line)' }}>
          {[false, true].map((a) => (
            <button key={String(a)} aria-pressed={annual === a} onClick={() => setAnnual(a)} className={`btn !border-0 !py-1.5 ${annual === a ? 'btn-gold' : ''}`}>
              {a ? t('Annual · 2 months complimentary', 'سنوي · شهران مجاناً') : t('Monthly', 'شهري')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-10 items-stretch">
        {TIERS.map((tier) => {
          const p = price(tier)
          return (
            <div key={tier.id} className={`panel p-6 flex flex-col relative ${tier.featured ? 'gold-frame !rounded-[1.25rem]' : ''}`} style={tier.featured ? { background: 'var(--bg2)', boxShadow: '0 0 46px rgba(232,201,136,.35), 0 0 2px rgba(232,201,136,.9)' } : undefined}>
              {tier.featured && (
                <span className="absolute -top-3 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 btn-gold rounded-full px-4 py-1 text-xs font-semibold whitespace-nowrap">{t('Most Chosen', 'الأكثر اختياراً')}</span>
              )}
              <h3 className="font-display text-3xl">{l(tier.name)}</h3>
              <div className="mt-3 flex items-baseline gap-1"><span className="num text-4xl">{p.v}</span><span className="text-sm" style={{ color: 'var(--muted)' }}>{p.per}</span></div>
              {tier.lead && <p className="text-sm mt-4 gold-ink font-semibold">{l(tier.lead)}</p>}
              <ul className={`space-y-3 flex-1 ${tier.lead ? 'mt-2' : 'mt-5'}`}>
                {tier.features.map((x) => (
                  <li key={x.en} className="flex gap-2 text-sm"><Check className="w-4 h-4 mt-0.5 shrink-0 gold-ink" />{l(x)}</li>
                ))}
              </ul>
              <a href={request(tier, true)} className={`btn mt-6 ${tier.featured ? 'btn-gold' : ''}`}>
                <Mail className="w-4 h-4" /> {t('Request Founders Circle access', 'اطلبي الانضمام لدائرة المؤسسين')}
              </a>
            </div>
          )
        })}
      </div>

      <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {assurance.map(([I, label], i) => (
          <div key={i} className="panel px-3 py-4 text-center">
            <I className="w-5 h-5 mx-auto gold-ink" strokeWidth={1.25} />
            <div className="text-sm mt-2 font-medium">{label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
