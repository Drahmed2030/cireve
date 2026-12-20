import type { CardValue, L, TemplateId } from '../lib/types'

export type FieldType = 'text' | 'number' | 'date' | 'textarea' | 'select'

export interface FieldDef {
  key: string
  type: FieldType
  label: L
  unit?: string
  /** rendered as N% (still financial: stripped by Hide Price) */
  percent?: boolean
  /** price / deposit / valuation / rate — physically stripped when Hide Price is on */
  financial?: boolean
  /** filled by the engine (computeDerived), not typed */
  derived?: boolean
  /** never serialized into a card; lives in the PIN-locked Formula Vault */
  vault?: boolean
  options?: { value: string; label: L }[]
  demo?: CardValue
  /** feeds the Care Ritual date logic */
  dateRole?: 'trial' | 'fitting' | 'pickup' | 'event'
}

export interface TemplateDef {
  id: TemplateId
  icon: 'Gem' | 'Sparkles' | 'Shirt' | 'Briefcase' | 'FlaskConical' | 'Car' | 'Watch'
  flagship: boolean
  category: 'jewelry' | 'beauty' | 'couture' | 'menswear' | 'perfume' | 'transport' | 'accessories'
  name: L
  tagline: L
  note?: L
  fields: FieldDef[]
}

const t = (en: string, ar: string): L => ({ en, ar })
const money = (key: string, en: string, ar: string, demo?: number, extra: Partial<FieldDef> = {}): FieldDef => ({
  key, type: 'number', label: t(en, ar), financial: true, demo, ...extra,
})
const txt = (key: string, en: string, ar: string, demo?: CardValue, extra: Partial<FieldDef> = {}): FieldDef => ({
  key, type: 'text', label: t(en, ar), demo, ...extra,
})
const num = (key: string, en: string, ar: string, unit: string, demo?: number): FieldDef => ({
  key, type: 'number', label: t(en, ar), unit, demo,
})
const date = (key: string, en: string, ar: string, demo?: string, dateRole?: FieldDef['dateRole']): FieldDef => ({
  key, type: 'date', label: t(en, ar), demo, dateRole,
})
const area = (key: string, en: string, ar: string, demo?: string, extra: Partial<FieldDef> = {}): FieldDef => ({
  key, type: 'textarea', label: t(en, ar), demo, ...extra,
})

/** Demo dates relative to today so presets always feel current. */
export function inDays(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

const karats = ['18', '21', '22', '24'].map((k) => ({ value: k, label: t(`${k}K`, `${k} قيراط`) }))

export const TEMPLATES: Record<TemplateId, TemplateDef> = {
  jewelry: {
    id: 'jewelry', icon: 'Gem', flagship: true, category: 'jewelry',
    name: t('Fine Jewelry & Gold', 'المجوهرات الفاخرة والذهب'),
    tagline: t('Transparent valuation, trade-in & provenance seal', 'تقييم شفاف وبدل وختم المنشأ'),
    note: t(
      "Displays the Maison's own transparent math only. Provides no religious or legal ruling.",
      'يعرض الحساب الشفاف الخاص بالدار فقط، ولا يقدّم أي حكم شرعي أو قانوني.',
    ),
    fields: [
      { key: 'mode', type: 'select', label: t('Mode', 'النمط'), demo: 'tradein', options: [
        { value: 'tradein', label: t('Trade-in', 'البدل') }, { value: 'sale', label: t('Sale only', 'بيع فقط') }] },
      money('rateBuy', 'Daily buying rate / g (24K)', 'سعر الشراء اليومي / جم (24)', 312),
      money('rateSell', 'Daily selling rate / g (24K)', 'سعر البيع اليومي / جم (24)', 318),
      num('oldWeight', 'Old gold weight', 'وزن الذهب القديم', 'g', 42.5),
      { key: 'oldKarat', type: 'select', label: t('Old gold karat', 'عيار الذهب القديم'), demo: '21', options: karats },
      num('stoneDeduction', 'Stone deduction', 'خصم الأحجار', 'g', 1.2),
      txt('newPiece', 'New piece', 'القطعة الجديدة', 'Solitaire bridal set, 1.8ct D-VVS1'),
      num('newWeight', 'New piece gold weight', 'وزن ذهب القطعة الجديدة', 'g', 36),
      { key: 'newKarat', type: 'select', label: t('New piece karat', 'عيار القطعة الجديدة'), demo: '18', options: karats },
      money('makingPerGram', 'Making charge / g', 'المصنعية / جم', 35),
      money('vatRate', 'VAT rate', 'نسبة ضريبة القيمة المضافة', 15, { percent: true }),
      money('oldValue', 'Old gold value', 'قيمة الذهب القديم', undefined, { derived: true }),
      money('newGoldValue', 'New gold value', 'قيمة الذهب الجديد', undefined, { derived: true }),
      money('makingTotal', 'Making total', 'إجمالي المصنعية', undefined, { derived: true }),
      money('vatAmount', 'VAT amount', 'مبلغ الضريبة', undefined, { derived: true }),
      money('netDifference', 'Net difference', 'صافي الفرق', undefined, { derived: true }),
      date('pickupDate', 'Pickup / delivery', 'موعد الاستلام', inDays(10), 'pickup'),
      txt('certificate', 'Certificate / serial', 'رقم الشهادة', 'GIA 2217934410'),
    ],
  },
  salon: {
    id: 'salon', icon: 'Sparkles', flagship: true, category: 'beauty',
    name: t('Luxury Salon · Bridal Trial', 'الصالون الفاخر · تجربة العروس'),
    tagline: t('Trial agreement with a private, PIN-locked formula vault', 'اتفاقية التجربة مع خزنة تركيبات خاصة محمية برمز'),
    fields: [
      { key: 'service', type: 'select', label: t('Service', 'الخدمة'), demo: 'both', options: [
        { value: 'hair', label: t('Bridal hair', 'تسريحة العروس') }, { value: 'makeup', label: t('Bridal makeup', 'مكياج العروس') },
        { value: 'both', label: t('Hair & makeup', 'شعر ومكياج') }] },
      txt('stylist', 'Lead artist', 'الفنانة الرئيسية', 'Layla Al-Mansouri'),
      date('trialDate', 'Trial date', 'موعد التجربة', inDays(12), 'trial'),
      date('eventDate', 'Occasion date', 'تاريخ المناسبة', inDays(35), 'event'),
      num('duration', 'Duration', 'المدة', 'min', 180),
      area('expectation', 'Realistic expectation note', 'ملاحظة التوقعات الواقعية',
        'Trial look is a faithful preview; final tones may vary slightly with lighting and skin condition on the day.'),
      num('adjustDays', 'Complimentary adjustment window', 'فترة التعديل المجانية', 'days', 7),
      money('price', 'Package price', 'سعر الباقة', 2800),
      money('deposit', 'Deposit', 'العربون', 800),
      area('formula', 'Colour / dye formula & stylist notes (PIN vault only)', 'تركيبة الصبغة وملاحظات الخبيرة (الخزنة فقط)',
        '7.1 + 8.34 (1:1) · 20vol · 35 min · gloss 9.02', { vault: true }),
    ],
  },
  couture: {
    id: 'couture', icon: 'Shirt', flagship: true, category: 'couture',
    name: t('Bridal Couture & Evening Gowns', 'فساتين الزفاف والسهرة'),
    tagline: t('Measurements, three fittings and pickup clarity', 'المقاسات وثلاث بروفات ووضوح الاستلام'),
    fields: [
      txt('garment', 'Garment', 'القطعة', 'Chantilly lace mermaid gown, cathedral train'),
      num('bust', 'Bust', 'الصدر', 'cm', 88), num('waist', 'Waist', 'الخصر', 'cm', 66),
      num('hips', 'Hips', 'الأرداف', 'cm', 94), num('height', 'Height', 'الطول', 'cm', 168),
      date('fitting1', 'Fitting 1', 'البروفة ١', inDays(7), 'fitting'),
      date('fitting2', 'Fitting 2', 'البروفة ٢', inDays(21), 'fitting'),
      date('fitting3', 'Fitting 3', 'البروفة ٣', inDays(30), 'fitting'),
      area('alterations', 'Alteration notes', 'ملاحظات التعديل', 'Take in side seams 1 cm; lower neckline 1.5 cm.'),
      area('fabric', 'Fabric & veil notes', 'ملاحظات القماش والطرحة', 'French Chantilly lace, silk tulle veil 3 m, hand-finished edge.'),
      date('pickupDate', 'Pickup date', 'موعد الاستلام', inDays(34), 'pickup'),
      date('eventDate', 'Occasion date', 'تاريخ المناسبة', inDays(40), 'event'),
      money('price', 'Gown price', 'سعر الفستان', 18500),
      money('deposit', 'Deposit paid', 'العربون المدفوع', 9000),
    ],
  },
  suits: {
    id: 'suits', icon: 'Briefcase', flagship: false, category: 'menswear',
    name: t('Bespoke Menswear & Suits', 'البدلات الرجالية الفاخرة'),
    tagline: t('Measurements, mill code, monogram, fittings', 'المقاسات ورمز القماش والمونوغرام والبروفات'),
    fields: [
      num('chest', 'Chest', 'الصدر', 'cm', 102), num('suitWaist', 'Waist', 'الخصر', 'cm', 88),
      num('shoulder', 'Shoulder', 'الكتف', 'cm', 47), num('sleeve', 'Sleeve', 'الكم', 'cm', 64), num('inseam', 'Inseam', 'طول الساق', 'cm', 81),
      txt('mill', 'Fabric mill code', 'رمز مصنع القماش', 'Loro Piana · Tasmanian S150 · LP-4417'),
      txt('lapel', 'Lapel', 'الياقة', 'Peak lapel, 9 cm'),
      txt('monogram', 'Monogram', 'المونوغرام', 'A.O. · gold thread · inner left'),
      date('fitting1', 'Fitting 1', 'البروفة ١', inDays(9), 'fitting'),
      date('fitting2', 'Fitting 2', 'البروفة ٢', inDays(23), 'fitting'),
      date('delivery', 'Final delivery', 'التسليم النهائي', inDays(32), 'pickup'),
      date('eventDate', 'Occasion date', 'تاريخ المناسبة', inDays(38), 'event'),
      money('price', 'Price', 'السعر', 12400), money('deposit', 'Deposit', 'العربون', 5000),
    ],
  },
  perfume: {
    id: 'perfume', icon: 'FlaskConical', flagship: false, category: 'perfume',
    name: t('Niche & Bespoke Perfumery', 'العطور الخاصة والمصمّمة'),
    tagline: t('Your wedding scent, notes and refill recall', 'عطر زفافك ومكوناته ورمز إعادة التعبئة'),
    fields: [
      txt('scent', 'Scent name', 'اسم العطر', 'Rêve de Cire'),
      txt('top', 'Top notes', 'النوتات العليا', 'Bergamot, pink pepper, saffron'),
      txt('heart', 'Heart notes', 'نوتات القلب', 'Damask rose, orange blossom, oud'),
      txt('base', 'Base notes', 'نوتات القاعدة', 'Ambergris, white musk, sandalwood'),
      txt('concentration', 'Concentration', 'التركيز', 'Extrait de Parfum 28%'),
      num('volume', 'Volume', 'الحجم', 'ml', 50),
      txt('engraving', 'Bottle engraving', 'نقش الزجاجة', 'A & M · 14 · 02 · 2027'),
      txt('refill', 'Refill recall code', 'رمز إعادة التعبئة', 'RDC-7K29-LM'),
      date('pickupDate', 'Ready on', 'جاهز في', inDays(18), 'pickup'),
      money('price', 'Price', 'السعر', 3200),
    ],
  },
  limousine: {
    id: 'limousine', icon: 'Car', flagship: false, category: 'transport',
    name: t('Limousine, Chauffeur & Floral Decor', 'الليموزين والسائق وتنسيق الزهور'),
    tagline: t('Vehicle, decor, route, schedule and terms', 'المركبة والتنسيق والمسار والجدول والشروط'),
    fields: [
      txt('vehicle', 'Vehicle', 'المركبة', 'Rolls-Royce Ghost, Arctic White'),
      area('decor', 'Agreed floral / ribbon decor', 'تنسيق الزهور والشرائط', 'White peonies & garden roses, ivory satin ribbon on bonnet.'),
      area('route', 'Pickup route', 'مسار الاستقبال', 'Bride residence → Ritz-Carlton Riyadh via King Fahd Rd.'),
      date('pickupDate', 'Pickup date', 'تاريخ الاستقبال', inDays(40), 'event'),
      txt('pickupTime', 'Exact time', 'الوقت بدقة', '18:30'),
      num('hours', 'Duration', 'المدة', 'h', 5),
      area('terms', 'Insurance terms', 'شروط التأمين', 'Fully insured, chauffeur licensed. Overtime billed per additional hour.'),
      money('price', 'Total price', 'السعر الإجمالي', 6500), money('deposit', 'Deposit', 'العربون', 2000),
    ],
  },
  accessories: {
    id: 'accessories', icon: 'Watch', flagship: false, category: 'accessories',
    name: t('Fine Accessories & Watches', 'الإكسسوارات والساعات الفاخرة'),
    tagline: t('Authenticity, sizing, engraving, care & warranty', 'الأصالة والمقاس والنقش والعناية والضمان'),
    fields: [
      txt('item', 'Item', 'القطعة', 'Ladies automatic watch, 18K rose gold'),
      txt('serial', 'Reference / serial', 'المرجع / الرقم التسلسلي', 'Ref. 7118/1R · SN 6120044'),
      txt('size', 'Size', 'المقاس', '35 mm case · 15.5 cm strap'),
      txt('engraving', 'Engraving', 'النقش', 'Forever — 14.02.2027'),
      area('care', 'Care record', 'سجل العناية', 'Avoid perfume contact; service interval 5 years; polish with dry cloth only.'),
      num('warranty', 'Warranty', 'الضمان', 'months', 24),
      date('purchaseDate', 'Purchase date', 'تاريخ الشراء', inDays(0), 'pickup'),
      money('price', 'Price', 'السعر', 41000),
    ],
  },
}

/** Arabic display names for field units. */
export const UNITS_AR: Record<string, string> = { g: 'جم', min: 'دقيقة', days: 'أيام', h: 'ساعات', months: 'شهرًا', cm: 'سم', ml: 'مل' }

export const FLAGSHIP: TemplateId[] = ['jewelry', 'salon', 'couture']
export const OTHERS: TemplateId[] = ['suits', 'perfume', 'limousine', 'accessories']
export const ALL_IDS = Object.keys(TEMPLATES) as TemplateId[]

export function financialKeys(id: TemplateId): string[] {
  return TEMPLATES[id].fields.filter((f) => f.financial).map((f) => f.key)
}
export function vaultKeys(id: TemplateId): string[] {
  return TEMPLATES[id].fields.filter((f) => f.vault).map((f) => f.key)
}
/** Keys a card is allowed to carry: schema fields minus vault-only fields. */
export function cardKeys(id: TemplateId): string[] {
  return TEMPLATES[id].fields.filter((f) => !f.vault).map((f) => f.key)
}

export function demoData(id: TemplateId): Record<string, CardValue> {
  const out: Record<string, CardValue> = {}
  for (const f of TEMPLATES[id].fields) if (f.demo !== undefined) out[f.key] = f.demo
  return out
}
