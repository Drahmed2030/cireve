import { useEffect, useMemo, useState } from 'react'
import { Printer, Share2, Stamp, Sparkles, Copy, EyeOff, ChevronDown } from 'lucide-react'
import { usePrefs } from '../i18n'
import CardView from '../components/CardView'
import Field from '../components/Field'
import Qr from '../components/Qr'
import PrintSheet from '../components/PrintSheet'
import TemplateIcon from '../components/TemplateIcon'
import { ALL_IDS, TEMPLATES, demoData } from '../core/schemas/templates'
import { computeJewelry } from '../core/lib/compute'
import { buildBody, encodeCard, issueCard, shareUrl } from '../core/lib/payload'
import * as vault from '../core/lib/vault'
import type { CardValue, MaisonProfile, SignedCard, StoredKeys, TemplateId } from '../core/lib/types'
import * as haptics from '../native/haptics'
import { printCard, shareLink } from '../native/share'
import { SHARE_ORIGIN } from '../native/config'
import { draftToJewelryData, type LoupeSealDraft } from '../core/lib/loupe'
import type { Notify } from '../App'

const DEFAULT_PROFILE: MaisonProfile = { name: '', city: '', goldRate: 312, currency: 'SAR', circle: [] }

export default function Counter({ notify, loupeDraft, onLoupeDraftUsed }: { notify: Notify; loupeDraft?: LoupeSealDraft | null; onLoupeDraftUsed?: () => void }) {
  const { t, l, lang } = usePrefs()
  const [profile, setProfile] = useState<MaisonProfile>(DEFAULT_PROFILE)
  const [keys, setKeys] = useState<StoredKeys | null>(null)
  const [tid, setTid] = useState<TemplateId>('jewelry')
  const [data, setData] = useState<Record<string, CardValue>>({})
  const [issued, setIssued] = useState<SignedCard | null>(null)
  const [hide, setHide] = useState(true)
  const [showProfile, setShowProfile] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    (async () => {
      const p = await vault.getProfile()
      if (p) setProfile({ ...DEFAULT_PROFILE, ...p }); else setShowProfile(true)
      setKeys((await vault.getKeys()) ?? null)
    })().catch(() => notify(t('Local storage is unavailable.', 'التخزين المحلي غير متاح.'), 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tpl = TEMPLATES[tid]
  const merged = useMemo(() => {
    const d = { ...data }
    if (tid === 'jewelry' && d.rateBuy === undefined) d.rateBuy = profile.goldRate
    return d
  }, [data, tid, profile.goldRate])
  const jewelry = tid === 'jewelry' ? computeJewelry(merged) : null
  const fields = tpl.fields.filter((f) => !f.vault && !f.derived)

  const links = useMemo(() => {
    if (!issued) return null
    return { full: shareUrl(SHARE_ORIGIN, encodeCard(issued)), free: shareUrl(SHARE_ORIGIN, encodeCard(issued, { hidePrice: true })) }
  }, [issued])
  const link = links ? (hide ? links.free : links.full) : ''

  // 1-tap bridge from the 3D Atelier Loupe: prefill the jewelry card, ready for the wax seal.
  useEffect(() => {
    if (!loupeDraft) return
    setTid('jewelry')
    setData(draftToJewelryData(loupeDraft))
    setIssued(null)
    notify(t('Loupe inspection ready — review and stamp the wax seal.', 'فحص العدسة جاهز — راجعيه واختمي بالشمع.'))
    onLoupeDraftUsed?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loupeDraft])

  const pick = (id: TemplateId) => { void haptics.tap(); setTid(id); setData({}); setIssued(null) }

  async function stamp() {
    void haptics.tap()
    if (!profile.name.trim()) { setShowProfile(true); notify(t('Enter your Maison name first.', 'أدخلي اسم الدار أولاً.'), 'error'); return }
    setBusy(true)
    try {
      await vault.saveProfile(profile)
      const k = keys ?? (await vault.ensureKeys())
      setKeys(k)
      const body = buildBody(tid, { ...merged }, profile, k.fp)
      const card = await issueCard(k, body)
      await vault.saveIssued({ id: body.id, card, createdAt: Date.now() })
      setIssued(card)
      await haptics.success() // wax seal stamped
    } catch (e) { void haptics.warning(); notify(String((e as Error).message), 'error') } finally { setBusy(false) }
  }

  async function share() {
    void haptics.tap()
    const r = await shareLink({
      title: `${issued!.body.maison.name} — CIREVE`,
      text: t(`Your sealed card from ${issued!.body.maison.name}`, `بطاقتك المختومة من ${issued!.body.maison.name}`),
      url: link,
    })
    if (r === 'copied') notify(t('Link copied.', 'تم نسخ الرابط.'))
    if (r === 'failed') notify(t('Could not open the share sheet.', 'تعذّر فتح قائمة المشاركة.'), 'error')
  }

  if (issued) {
    return (
      <div className="space-y-4 max-w-md mx-auto">
        <div className="gold-frame"><div className="inner"><div className="p-0"><CardView card={issued} verified /></div></div></div>
        <div className="panel p-4 flex flex-col items-center gap-3 no-print">
          <button className={`chip ${hide ? '' : ''}`} aria-pressed={hide} onClick={() => { void haptics.tap(); setHide(!hide) }}>
            <EyeOff className="inline w-4 h-4 me-1" />{hide ? t('Price hidden in link', 'السعر مخفي في الرابط') : t('Price shown in link', 'السعر ظاهر في الرابط')}
          </button>
          <Qr value={link} size={190} label="CIREVE card QR" />
          <div className="grid grid-cols-2 gap-2 w-full">
            <button className="btn btn-gold btn-block col-span-2" onClick={share}><Share2 className="w-4 h-4" />{t('Share / AirDrop', 'مشاركة / AirDrop')}</button>
            <button className="btn btn-block" onClick={() => { void haptics.tap(); printCard() }}><Printer className="w-4 h-4" />{t('Print card / QR', 'طباعة البطاقة / QR')}</button>
            <button className="btn btn-block" onClick={async () => { void haptics.tap(); await navigator.clipboard?.writeText(link).catch(() => undefined); notify(t('Link copied.', 'تم نسخ الرابط.')) }}><Copy className="w-4 h-4" />{t('Copy link', 'نسخ الرابط')}</button>
          </div>
          <button className="btn btn-block" onClick={() => { void haptics.tap(); setIssued(null); setData({}) }}>{t('New card', 'بطاقة جديدة')}</button>
        </div>
        <PrintSheet card={issued} link={link} />
      </div>
    )
  }

  return (
    <div className="space-y-4 max-w-md mx-auto">
      <div>
        <h1 className="font-display text-3xl gold-text">{t('Boutique Counter', 'كاونتر البوتيك')}</h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('Pick, fill, stamp — a sealed card in 15 seconds.', 'اختاري، عبّئي، اختمي — بطاقة مختومة في ١٥ ثانية.')}</p>
      </div>

      <div className="chips" role="listbox" aria-label={t('Category', 'الفئة')}>
        {ALL_IDS.map((id) => (
          <button key={id} className="chip flex items-center gap-1.5" aria-pressed={tid === id} onClick={() => pick(id)}>
            <TemplateIcon name={TEMPLATES[id].icon} className="w-4 h-4" />{l(TEMPLATES[id].name).split(' & ')[0].split(' و')[0]}
          </button>
        ))}
      </div>

      <div className="panel p-3">
        <button className="w-full flex items-center justify-between text-sm font-semibold" onClick={() => { void haptics.tick(); setShowProfile(!showProfile) }}>
          <span>{profile.name || t('Your Maison', 'داركِ')}{profile.city ? ` · ${profile.city}` : ''}</span><ChevronDown className="w-4 h-4" />
        </button>
        {showProfile && (
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div><label className="lbl">{t('Maison name', 'اسم الدار')}</label><input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
            <div><label className="lbl">{t('City', 'المدينة')}</label><input className="input" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} /></div>
            <div><label className="lbl">{t('Currency', 'العملة')}</label><input className="input" value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value.toUpperCase().slice(0, 4) })} /></div>
            <div><label className="lbl">{t('Gold rate / g (24K)', 'سعر الذهب / جم (24)')}</label><input className="input num" type="number" inputMode="decimal" value={profile.goldRate} onChange={(e) => setProfile({ ...profile, goldRate: Number(e.target.value) })} /></div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {fields.map((f) => <Field key={f.key} f={f} value={merged[f.key]} onChange={(v) => setData((d) => ({ ...d, [f.key]: v }))} />)}
      </div>

      {jewelry && (
        <div className="crisp p-3 text-sm flex justify-between items-baseline">
          <span className="muted">{t('Net difference', 'صافي الفرق')}</span>
          <span className="num text-xl">{jewelry.netDifference.toLocaleString('en-US')} <span className="text-xs">{profile.currency}</span></span>
        </div>
      )}

      <div className="flex gap-2">
        <button className="btn" onClick={() => { void haptics.tap(); setData(demoData(tid)) }}><Sparkles className="w-4 h-4" />{t('Sample', 'عيّنة')}</button>
        <button className="btn btn-gold flex-1" disabled={busy} onClick={stamp}><Stamp className="w-5 h-5" />{busy ? t('Sealing…', 'جارٍ الختم…') : t('Stamp the Wax Seal', 'اختمي بالشمع')}</button>
      </div>
      <p className="text-[11px] text-center" style={{ color: 'var(--muted)' }}>{lang === 'ar' ? 'يُوقَّع على جهازك بمفتاح الدار الخاص — لا خوادم.' : 'Signed on this device with your Maison key — no servers.'}</p>
    </div>
  )
}
