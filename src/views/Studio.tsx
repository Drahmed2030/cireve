import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Printer, Wand2, Lock, Unlock, Trash2, ImagePlus, KeyRound, Plus, FileSignature } from 'lucide-react'
import { usePrefs } from '../i18n'
import CardView from '../components/CardView'
import ShareBlock from '../components/ShareBlock'
import TemplateIcon from '../components/TemplateIcon'
import BackupPanel from '../components/BackupPanel'
import { FLAGSHIP, OTHERS, TEMPLATES, UNITS_AR, demoData, type FieldDef } from '../schemas/templates'
import { computeJewelry } from '../lib/compute'
import { buildBody, encodeCard, issueCard, shareUrl } from '../lib/payload'
import { compressPhoto } from '../lib/image'
import { printCard, saveCardPng } from '../lib/export'
import { CITIES, type DirectoryEntry } from '../data/directory'
import { searchDirectory } from '../lib/directory'
import * as vault from '../lib/vault'
import { draftToJewelryData, takeLoupeDraft } from '../lib/loupe'
import type { CardValue, MaisonProfile, SignedCard, StoredKeys, TemplateId } from '../lib/types'

const DEFAULT_PROFILE: MaisonProfile = { name: '', city: '', goldRate: 312, currency: 'SAR', circle: [] }

function Field({ f, value, onChange }: { f: FieldDef; value: CardValue | undefined; onChange: (v: CardValue) => void }) {
  const { l, lang } = usePrefs()
  const v = value ?? ''
  const label = <label className="lbl">{l(f.label)}{f.unit ? ` (${lang === 'ar' ? (UNITS_AR[f.unit] ?? f.unit) : f.unit})` : ''}</label>
  if (f.type === 'select')
    return <div>{label}<select className="input" value={String(v)} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{l(o.label)}</option>)}</select></div>
  if (f.type === 'textarea')
    return <div className="sm:col-span-2">{label}<textarea className="input" value={String(v)} onChange={(e) => onChange(e.target.value)} /></div>
  if (f.type === 'number')
    return <div>{label}<input className="input num" type="number" inputMode="decimal" step="any" value={String(v)} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} /></div>
  return <div>{label}<input className="input" type={f.type === 'date' ? 'date' : 'text'} value={String(v)} onChange={(e) => onChange(e.target.value)} /></div>
}

function Photos({ cardId }: { cardId: string }) {
  const { t } = usePrefs()
  const [pics, setPics] = useState<Record<string, string | undefined>>({})
  useEffect(() => { (async () => setPics({ before: await vault.getPhoto(cardId, 'before'), after: await vault.getPhoto(cardId, 'after') }))() }, [cardId])
  return (
    <div className="panel p-4">
      <div className="text-sm font-semibold flex items-center gap-2"><Lock className="w-4 h-4" />{t('Trial photos — stored only on this device', 'صور التجربة — تُحفظ على هذا الجهاز فقط')}</div>
      <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{t('Compressed locally. Never placed in any link, QR or card.', 'تُضغط محليًا. لا تُضمَّن أبدًا في أي رابط أو رمز QR أو بطاقة.')}</p>
      <div className="grid grid-cols-2 gap-3 mt-3">
        {(['before', 'after'] as const).map((k) => (
          <label key={k} className="crisp aspect-[3/4] flex items-center justify-center cursor-pointer overflow-hidden relative">
            {pics[k] ? <img src={pics[k]} alt={k} className="w-full h-full object-cover" /> : <span className="text-xs flex flex-col items-center gap-1"><ImagePlus className="w-5 h-5" />{k === 'before' ? t('Before', 'قبل') : t('After', 'بعد')}</span>}
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return
              const url = await compressPhoto(f)
              await vault.savePhoto(cardId, k, url); setPics((p) => ({ ...p, [k]: url }))
            }} />
          </label>
        ))}
      </div>
    </div>
  )
}

function FormulaVault({ pin, setPin }: { pin: string | null; setPin: (p: string | null) => void }) {
  const { t, date } = usePrefs()
  const [has, setHas] = useState<boolean | null>(null)
  const [entry, setEntry] = useState('')
  const [err, setErr] = useState('')
  const [list, setList] = useState<vault.FormulaPlain[]>([])
  const [ref, setRef] = useState('')
  const [text, setText] = useState('')

  useEffect(() => { vault.hasPin().then(setHas) }, [])
  const refresh = async (p: string) => setList(await vault.listFormulas(p))
  useEffect(() => { if (pin) refresh(pin) }, [pin])

  if (has === null) return null
  if (!pin) {
    return (
      <div className="panel p-5 max-w-sm">
        <div className="flex items-center gap-2 font-semibold"><KeyRound className="w-4 h-4" />{has ? t('Unlock Formula Vault', 'فتح خزنة التركيبات') : t('Create a 4-digit Maison PIN', 'أنشئي رمزًا من 4 أرقام للدار')}</div>
        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{t('Formulas are encrypted on this device and never added to client cards.', 'التركيبات مشفرة على هذا الجهاز ولا تُضاف أبدًا إلى بطاقات العملاء.')}</p>
        <input className="input num mt-3 tracking-[.5em] text-center" inputMode="numeric" maxLength={4} type="password" placeholder="••••" value={entry} onChange={(e) => { setEntry(e.target.value.replace(/\D/g, '')); setErr('') }} />
        {err && <p className="text-xs mt-2 text-red-500">{err}</p>}
        <button className="btn btn-gold mt-3 w-full" disabled={entry.length !== 4} onClick={async () => {
          try {
            if (!has) { await vault.setupPin(entry); setHas(true) }
            if (await vault.unlockPin(entry)) setPin(entry); else setErr(t('Wrong PIN', 'رمز خاطئ'))
          } catch (e) { setErr(String((e as Error).message)) }
          setEntry('')
        }}>{has ? <><Unlock className="w-4 h-4" />{t('Unlock', 'فتح')}</> : t('Create PIN', 'إنشاء الرمز')}</button>
      </div>
    )
  }
  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2 font-semibold me-auto"><Unlock className="w-4 h-4 text-[#4E6B5C]" />{t('Formula Vault (unlocked)', 'خزنة التركيبات (مفتوحة)')}
        <button className="btn !py-1 !text-xs ms-auto" onClick={() => setPin(null)}><Lock className="w-3.5 h-3.5" />{t('Lock', 'قفل')}</button></div>
      <div className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 mt-4 items-end">
        <div><label className="lbl">{t('Client reference', 'مرجع العميلة')}</label><input className="input" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
        <div><label className="lbl">{t('Formula / stylist notes', 'التركيبة / ملاحظات الخبيرة')}</label><input className="input" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <button className="btn btn-gold" disabled={!text} onClick={async () => { await vault.addFormula(pin, ref, text); setRef(''); setText(''); refresh(pin) }}><Plus className="w-4 h-4" />{t('Add', 'إضافة')}</button>
      </div>
      <ul className="mt-4 space-y-2">
        {list.map((r) => (
          <li key={r.id} className="crisp p-3 flex items-start gap-3">
            <div className="flex-1"><div className="text-xs muted-ink num opacity-70">{r.ref || '—'} · {date(r.createdAt)}</div><div className="num font-medium text-sm mt-1" style={{ fontWeight: 500 }}>{r.text}</div></div>
            <button aria-label="delete" onClick={async () => { await vault.deleteFormula(r.id); refresh(pin) }}><Trash2 className="w-4 h-4 opacity-60" /></button>
          </li>
        ))}
        {list.length === 0 && <li className="text-sm" style={{ color: 'var(--muted)' }}>{t('No formulas stored yet.', 'لا توجد تركيبات بعد.')}</li>}
      </ul>
    </div>
  )
}

/** Searchable one-tap picker over the curated directory; manual entry stays available. */
function PartnerPicker({ city, onPick }: { city: string; onPick: (name: string, city: string) => void }) {
  const { t, l, lang } = usePrefs()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const home = CITIES.find((c) => c.id.toLowerCase() === city.trim().toLowerCase() || c.ar === city.trim())?.id
  const list = useMemo(() => searchDirectory({ q, city: home ?? 'all' }).slice(0, 6), [q, home])
  return (
    <div className="relative sm:col-span-2">
      <input className="input" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={t('Pick from Curated Directory… (or type below)', 'اختاري من الدليل المختار… (أو اكتبي أدناه)')} aria-label={t('Search directory', 'ابحث في الدليل')} />
      {open && list.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full panel p-1 max-h-60 overflow-auto" role="listbox">
          {list.map((e: DirectoryEntry) => (
            <li key={e.id}>
              <button type="button" className="w-full text-start px-3 py-2 rounded-lg hover:bg-black/5 text-sm" onMouseDown={(ev) => ev.preventDefault()}
                onClick={() => { onPick(e.name.en, e.cities.includes(home!) ? home! : e.cities[0] ?? city); setQ(''); setOpen(false) }}>
                <span className="font-semibold">{l(e.name)}</span>
                <span className="text-xs ms-2" style={{ color: 'var(--muted)' }}>{e.cities.slice(0, 3).map((c) => lang === 'ar' ? CITIES.find((x) => x.id === c)!.ar : c).join(' · ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Studio() {
  const { t, l, date } = usePrefs()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'issue' | 'vault'>('issue')
  const [profile, setProfile] = useState<MaisonProfile>(DEFAULT_PROFILE)
  const [keys, setKeys] = useState<StoredKeys | null>(null)
  const [tid, setTid] = useState<TemplateId>(() => (params.get('t') as TemplateId) in TEMPLATES ? (params.get('t') as TemplateId) : 'jewelry')
  const [data, setData] = useState<Record<string, CardValue>>(() => {
    const id = params.get('t') as TemplateId
    return params.get('demo') === '1' && id in TEMPLATES ? demoData(id) : {}
  })
  const [pin, setPin] = useState<string | null>(null)
  const [issued, setIssued] = useState<{ card: SignedCard } | null>(null)
  const [history, setHistory] = useState<vault.IssuedRecord[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    (async () => {
      const p = await vault.getProfile()
      if (p) setProfile({ ...DEFAULT_PROFILE, ...p })
      setKeys((await vault.getKeys()) ?? null)
      setHistory(await vault.listIssued())
    })().catch(() => setError(t('Local storage is unavailable in this browser mode.', 'التخزين المحلي غير متاح في وضع المتصفح هذا.')))
    // 1-tap bridge from the 3D Atelier Loupe: prefill the jewelry card for the wax seal.
    if (params.get('loupe') === '1') {
      const d = takeLoupeDraft()
      if (d) { setTid('jewelry'); setData(draftToJewelryData(d)); setIssued(null) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tpl = TEMPLATES[tid]
  const pickTemplate = (id: TemplateId) => { setTid(id); setData({}); setIssued(null) }
  const merged = useMemo(() => {
    const d = { ...data }
    if (tid === 'jewelry' && d.rateBuy === undefined) d.rateBuy = profile.goldRate
    return d
  }, [data, tid, profile.goldRate])
  const jewelry = tid === 'jewelry' ? computeJewelry(merged) : null

  const setProf = (patch: Partial<MaisonProfile>) => setProfile((p) => ({ ...p, ...patch }))
  const setCircle = (i: number, patch: Partial<{ name: string; city: string }>) =>
    setProfile((p) => { const c = [...p.circle]; c[i] = { ...(c[i] ?? { name: '', city: '' }), ...patch }; return { ...p, circle: c } })

  async function issue() {
    setError('')
    if (!profile.name.trim()) { setError(t('Enter your Maison name first.', 'أدخلي اسم الدار أولاً.')); return }
    setBusy(true)
    try {
      await vault.saveProfile(profile)
      const k = keys ?? (await vault.ensureKeys())
      setKeys(k)
      const raw = { ...merged }
      const body = buildBody(tid, raw, profile, k.fp)
      const card = await issueCard(k, body)
      await vault.saveIssued({ id: body.id, card, createdAt: Date.now() })
      // Vault-only fields go to the PIN vault, never to the card.
      for (const f of tpl.fields.filter((x) => x.vault)) {
        const v = String(raw[f.key] ?? '').trim()
        if (v && pin) await vault.addFormula(pin, body.id, v)
      }
      setIssued({ card })
      setHistory(await vault.listIssued())
    } catch (e) { setError(String((e as Error).message)) } finally { setBusy(false) }
  }

  const origin = window.location.origin
  const links = useMemo(() => {
    if (!issued) return null
    return {
      full: shareUrl(origin, encodeCard(issued.card)),
      free: shareUrl(origin, encodeCard(issued.card, { hidePrice: true })),
    }
  }, [issued, origin])
  const fname = issued ? `cireve-${issued.card.body.id}` : ''

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-end gap-4 flex-wrap">
        <h1 className="font-display text-5xl gold-text me-auto">{t('Maison Studio', 'استوديو الدار')}</h1>
        <div className="flex gap-2">
          <button className={`btn ${tab === 'issue' ? 'btn-gold' : ''}`} onClick={() => setTab('issue')}><FileSignature className="w-4 h-4" />{t('Issue a card', 'إصدار بطاقة')}</button>
          <button className={`btn ${tab === 'vault' ? 'btn-gold' : ''}`} onClick={() => setTab('vault')}><Lock className="w-4 h-4" />{t('Vault & Records', 'الخزنة والسجلات')}</button>
        </div>
      </div>

      {error && <div className="mt-4 p-3 rounded-lg text-sm" style={{ background: '#8a2b1f', color: '#fff' }} role="alert">{error}</div>}

      {tab === 'vault' ? (
        <div className="mt-8 space-y-6">
          <FormulaVault pin={pin} setPin={setPin} />
          <div className="panel p-5">
            <div className="font-semibold">{t('Issued cards (this device)', 'البطاقات الصادرة (هذا الجهاز)')}</div>
            <ul className="mt-3 space-y-2">
              {history.map((r) => (
                <li key={r.id} className="crisp p-3 flex items-center gap-3 text-sm">
                  <TemplateIcon name={TEMPLATES[r.card.body.t].icon} />
                  <span className="flex-1">{l(TEMPLATES[r.card.body.t].name)} · <span className="num">#{r.id}</span> · <span className="num">{date(r.createdAt)}</span></span>
                  <button className="btn !py-1 !text-xs" style={{ color: 'var(--card-ink)' }} onClick={() => { setTid(r.card.body.t); setIssued({ card: r.card }); setTab('issue') }}>{t('Open', 'فتح')}</button>
                </li>
              ))}
              {history.length === 0 && <li className="text-sm" style={{ color: 'var(--muted)' }}>{t('Nothing issued yet.', 'لم يصدر شيء بعد.')}</li>}
            </ul>
          </div>
          <BackupPanel scope="maison" onDone={async () => { const p = await vault.getProfile(); if (p) setProfile({ ...DEFAULT_PROFILE, ...p }); setKeys((await vault.getKeys()) ?? null); setHistory(await vault.listIssued()) }} />
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_minmax(0,1fr)] gap-8 mt-8">
          <div className="space-y-6">
            {/* Maison profile */}
            <section className="panel p-5">
              <div className="font-semibold mb-3">{t('1 · Maison profile', '١ · ملف الدار')}</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="lbl">{t('Maison name', 'اسم الدار')}</label><input className="input" value={profile.name} onChange={(e) => setProf({ name: e.target.value })} placeholder="Maison Aurelia" /></div>
                <div><label className="lbl">{t('City', 'المدينة')}</label><input className="input" value={profile.city} onChange={(e) => setProf({ city: e.target.value })} placeholder="Riyadh" /></div>
                <div><label className="lbl">{t('Currency', 'العملة')}</label><input className="input" value={profile.currency} onChange={(e) => setProf({ currency: e.target.value.toUpperCase().slice(0, 4) })} /></div>
                <div><label className="lbl">{t("Today's gold buying rate / g (24K)", 'سعر شراء الذهب اليوم / جم (24)')}</label><input className="input num" type="number" value={profile.goldRate} onChange={(e) => setProf({ goldRate: Number(e.target.value) })} /></div>
              </div>
              <div className="mt-4 text-xs tracking-widest uppercase" style={{ color: 'var(--gold-ink)' }}>{t('Quiet Atelier Circle (optional, max 2)', 'دائرة التوصية الصامتة (اختياري، حد أقصى 2)')}</div>
              <div className="grid sm:grid-cols-2 gap-3 mt-2">
                {[0, 1].map((i) => (
                  <div key={i} className="grid grid-cols-2 gap-2 sm:col-span-2">
                    <PartnerPicker city={profile.city} onPick={(name, c) => setCircle(i, { name, city: c })} />
                    <input className="input" placeholder={t('Partner Maison', 'الدار الشريكة')} value={profile.circle[i]?.name ?? ''} onChange={(e) => setCircle(i, { name: e.target.value })} />
                    <input className="input" placeholder={t('City', 'المدينة')} value={profile.circle[i]?.city ?? ''} onChange={(e) => setCircle(i, { city: e.target.value })} />
                  </div>
                ))}
              </div>
              <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>
                {keys ? <>{t('Seal key', 'مفتاح الختم')}: <span className="num">{keys.alg} · {keys.fp}</span></> : t('Your signing key is generated on this device at your first card.', 'يُنشأ مفتاح التوقيع على هذا الجهاز عند أول بطاقة.')}
              </p>
            </section>

            {/* Template */}
            <section className="panel p-5">
              <div className="font-semibold mb-3">{t('2 · Choose a Maison template', '٢ · اختاري قالب الدار')}</div>
              <div className="grid sm:grid-cols-3 gap-3">
                {FLAGSHIP.map((id) => (
                  <button key={id} onClick={() => pickTemplate(id)} className={`text-start p-3 rounded-xl border transition-colors duration-500 ease-out ${tid === id ? 'shadow-glow' : ''}`} style={{ borderColor: tid === id ? '#E8C988' : 'var(--line)' }}>
                    <TemplateIcon name={TEMPLATES[id].icon} className="w-6 h-6 gold-ink" />
                    <div className="font-display text-lg mt-2 leading-tight">{l(TEMPLATES[id].name)}</div>
                    <div className="text-[10px] tracking-widest uppercase mt-1" style={{ color: 'var(--gold-ink)' }}>{t('Flagship', 'رئيسي')}</div>
                  </button>
                ))}
              </div>
              <div className="text-xs mt-4 mb-2" style={{ color: 'var(--muted)' }}>{t('Other Occasion Maisons', 'دور المناسبات الأخرى')}</div>
              <div className="flex gap-2 flex-wrap">
                {OTHERS.map((id) => (
                  <button key={id} onClick={() => pickTemplate(id)} className={`btn !py-1.5 !text-xs ${tid === id ? 'btn-gold' : ''}`}><TemplateIcon name={TEMPLATES[id].icon} className="w-4 h-4" />{l(TEMPLATES[id].name)}</button>
                ))}
              </div>
            </section>

            {/* Form */}
            <section className="panel p-5">
              <div className="flex items-center mb-3">
                <div className="font-semibold me-auto">{t('3 · Details', '٣ · التفاصيل')} — {l(tpl.name)}</div>
                <button className="btn !py-1.5 !text-xs whitespace-nowrap shrink-0" onClick={() => { setData(demoData(tid)); setIssued(null) }}><Wand2 className="w-3.5 h-3.5" />{t('Demo preset', 'قيم تجريبية')}</button>
              </div>
              <div key={tid} className="grid sm:grid-cols-2 gap-3 wave-in">
                {tpl.fields.filter((f) => !f.derived && !f.vault).map((f) => (
                  <Field key={f.key} f={f} value={merged[f.key]} onChange={(v) => setData((d) => ({ ...d, [f.key]: v }))} />
                ))}
              </div>
              {tpl.fields.filter((f) => f.vault).map((f) => (
                <div key={f.key} className="mt-4 p-3 rounded-xl" style={{ border: '1px dashed var(--line)' }}>
                  {pin ? (
                    <Field f={f} value={merged[f.key]} onChange={(v) => setData((d) => ({ ...d, [f.key]: v }))} />
                  ) : (
                    <div className="flex items-center gap-3 text-sm"><Lock className="w-4 h-4" /><span className="flex-1">{t('Private formula notes stay in the PIN vault. Unlock it to attach a formula to this card’s record.', 'تبقى ملاحظات التركيبة الخاصة في الخزنة المحمية. افتحيها لإرفاق تركيبة بسجل هذه البطاقة.')}</span>
                      <button className="btn !py-1 !text-xs" onClick={() => setTab('vault')}>{t('Open vault', 'فتح الخزنة')}</button></div>
                  )}
                </div>
              ))}
              {jewelry && (
                <div className="crisp mt-5 p-4">
                  <div className="text-xs tracking-widest uppercase opacity-70 mb-2">{t('Live valuation', 'التقييم المباشر')}</div>
                  <dl className="grid grid-cols-2 gap-y-1 text-sm">
                    {([['oldValue', 'Old gold value', 'قيمة الذهب القديم'], ['newGoldValue', 'New gold value', 'قيمة الذهب الجديد'], ['makingTotal', 'Making', 'المصنعية'], ['vatAmount', 'VAT', 'الضريبة']] as const).map(([k, en, ar]) => (
                      <div key={k} className="contents"><dt className="opacity-70">{t(en, ar)}</dt><dd className="num text-end">{jewelry[k].toLocaleString('en-US')}</dd></div>
                    ))}
                    <dt className="font-semibold pt-2">{t('Net difference', 'صافي الفرق')}</dt><dd className="num text-end text-2xl pt-1">{jewelry.netDifference.toLocaleString('en-US')} <span className="text-xs">{profile.currency}</span></dd>
                  </dl>
                </div>
              )}
              <button className="btn btn-gold mt-5 w-full !py-3" disabled={busy} onClick={issue}><FileSignature className="w-4 h-4" />{busy ? '…' : t('Seal & issue card', 'ختم وإصدار البطاقة')}</button>
            </section>
          </div>

          {/* Result */}
          <div className="space-y-5 lg:sticky lg:top-24 self-start">
            {issued && links ? (
              <>
                <CardView ref={cardRef} card={issued.card} verified />
                <div className="flex gap-2 flex-wrap justify-center">
                  <button className="btn" onClick={() => cardRef.current && saveCardPng(cardRef.current, fname)}><Download className="w-4 h-4" />{t('Save PNG', 'حفظ PNG')}</button>
                  <button className="btn" onClick={printCard}><Printer className="w-4 h-4" />{t('Print / PDF', 'طباعة / PDF')}</button>
                </div>
                <ShareBlock title={t('Client link (full card)', 'رابط العميلة (البطاقة كاملة)')} link={links.full} message={t(`${issued.card.body.maison.name} — your sealed card`, `${issued.card.body.maison.name} — بطاقتك المختومة`)} />
                <ShareBlock title={t('Hide Price link (price fields physically removed)', 'رابط بدون سعر (الحقول المالية محذوفة فعليًا)')} link={links.free} message={t(`${issued.card.body.maison.name} — sealed card`, `${issued.card.body.maison.name} — بطاقة مختومة`)} />
                {(issued.card.body.t === 'salon' || issued.card.body.t === 'couture') && <Photos cardId={issued.card.body.id} />}
              </>
            ) : (
              <div className="panel p-10 text-center" style={{ color: 'var(--muted)' }}>
                <FileSignature className="w-10 h-10 mx-auto gold-ink" strokeWidth={1} />
                <p className="font-display text-2xl mt-3" style={{ color: 'var(--ink)' }}>{t('Your sealed card appears here', 'ستظهر بطاقتك المختومة هنا')}</p>
                <p className="text-sm mt-1">{t('Fill the details and seal — about 20 seconds.', 'املئي التفاصيل واختمي — نحو 20 ثانية.')}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
