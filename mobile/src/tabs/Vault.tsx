import { useCallback, useEffect, useState } from 'react'
import { ScanFace, Fingerprint, ShieldCheck, Lock, Trash2, Camera as CameraIcon, KeyRound, Plus, Download, Upload, IdCard, Images, FlaskConical, Archive } from 'lucide-react'
import { usePrefs } from '../i18n'
import CardView from '../components/CardView'
import PinPad from '../components/PinPad'
import * as vault from '../core/lib/vault'
import { TEMPLATES } from '../core/schemas/templates'
import { authenticate, biometricStatus, type BiometricStatus } from '../native/biometric'
import { capturePrivatePhoto } from '../native/camera'
import { deletePrivatePhoto, listPrivatePhotos, readPrivatePhoto, savePrivatePhoto, type PhotoKind, type PhotoMeta } from '../native/privatePhotos'
import { createEncryptedBackup, restoreEncryptedBackup } from '../native/backup'
import { shareFile } from '../native/share'
import * as haptics from '../native/haptics'
import type { Notify } from '../App'

type Gate = 'loading' | 'setup' | 'locked' | 'open'
type Section = 'cards' | 'photos' | 'formulas' | 'backup'

export default function Vault({ notify, rev }: { notify: Notify; rev: number }) {
  const { t, l, date } = usePrefs()
  const [gate, setGate] = useState<Gate>('loading')
  const [bio, setBio] = useState<BiometricStatus>({ available: false, kind: 'none' })
  const [pin, setPin] = useState<string | null>(null)
  const [pinErr, setPinErr] = useState(false)
  const [firstPin, setFirstPin] = useState<string | null>(null)
  const [section, setSection] = useState<Section>('cards')
  // Face ID / biometric vault lock preference (device-local). PIN always remains the fallback.
  const [bioLock, setBioLock] = useState<boolean>(() => { try { return localStorage.getItem('cireve.vault.biometric') !== 'off' } catch { return true } })
  const toggleBioLock = () => {
    void haptics.tick()
    setBioLock((v) => { const n = !v; try { localStorage.setItem('cireve.vault.biometric', n ? 'on' : 'off') } catch { /* private mode */ } return n })
  }

  useEffect(() => {
    (async () => {
      setBio(await biometricStatus())
      setGate((await vault.hasPin()) ? 'locked' : 'setup')
    })().catch(() => notify(t('Local storage is unavailable.', 'التخزين المحلي غير متاح.'), 'error'))
    const lock = () => { if (document.visibilityState === 'hidden') { setPin(null); setGate((g) => (g === 'open' ? 'locked' : g)) } }
    document.addEventListener('visibilitychange', lock)
    return () => document.removeEventListener('visibilitychange', lock)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const unlockBio = useCallback(async () => {
    const r = await authenticate(t('Unlock your private Vault', 'افتحي خزنتك الخاصة'), t('Use PIN', 'استخدام الرمز'))
    if (r === 'ok') { void haptics.success(); setGate('open') } else if (r === 'failed') { void haptics.warning(); notify(t('Biometric check failed — use your PIN.', 'فشل التحقق الحيوي — استخدمي الرمز.'), 'error') }
  }, [notify, t])
  useEffect(() => { if (gate === 'locked' && bio.available && bioLock) void unlockBio() }, [gate, bio.available, bioLock, unlockBio])

  async function onPin(p: string) {
    setPinErr(false)
    if (gate === 'setup') {
      if (!firstPin) { setFirstPin(p); return }
      if (firstPin !== p) { setFirstPin(null); setPinErr(true); void haptics.warning(); notify(t('PINs did not match — start again.', 'الرمزان غير متطابقين — أعيدي المحاولة.'), 'error'); return }
      await vault.setupPin(p); setPin(p); setGate('open'); void haptics.success(); return
    }
    if (await vault.unlockPin(p)) { setPin(p); setGate('open'); void haptics.success() } else { setPinErr(true); void haptics.warning() }
  }

  if (gate === 'loading') return null
  if (gate !== 'open') {
    const BioIcon = bio.kind === 'face' ? ScanFace : Fingerprint
    return (
      <div className="max-w-sm mx-auto text-center pt-4">
        <Lock className="w-10 h-10 mx-auto gold-ink" strokeWidth={1.2} />
        <h1 className="font-display text-3xl gold-text mt-2">{t('Private Vault', 'الخزنة الخاصة')}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
          {gate === 'setup'
            ? (firstPin ? t('Confirm your 4-digit PIN.', 'أكّدي رمزكِ المكوّن من ٤ أرقام.') : t('Create a 4-digit PIN. It also encrypts your formulas.', 'أنشئي رمزًا من ٤ أرقام. وهو يشفّر تركيباتك أيضًا.'))
            : t('Locked on this device.', 'مقفلة على هذا الجهاز.')}
        </p>
        {gate === 'locked' && bio.available && <button className="btn btn-gold mt-4" onClick={unlockBio}><BioIcon className="w-5 h-5" />{bio.kind === 'face' ? t('Unlock with Face ID', 'فتح بالوجه') : t('Unlock with Touch ID', 'فتح بالبصمة')}</button>}
        <PinPad key={String(firstPin)} onComplete={onPin} error={pinErr} />
      </div>
    )
  }

  const sections: { id: Section; icon: typeof IdCard; en: string; ar: string }[] = [
    { id: 'cards', icon: IdCard, en: 'Cards', ar: 'البطاقات' }, { id: 'photos', icon: Images, en: 'Photos', ar: 'الصور' },
    { id: 'formulas', icon: FlaskConical, en: 'Formulas', ar: 'التركيبات' }, { id: 'backup', icon: Archive, en: 'Backup', ar: 'نسخة' },
  ]
  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-3xl gold-text me-auto">{t('Vault', 'الخزنة')}</h1>
        <button className="btn !py-1.5" onClick={() => { void haptics.tap(); setPin(null); setGate('locked') }}><Lock className="w-4 h-4" />{t('Lock', 'قفل')}</button>
      </div>
      <div className="chips">
        {sections.map(({ id, icon: I, en, ar }) => <button key={id} className="chip flex items-center gap-1.5" aria-pressed={section === id} onClick={() => { void haptics.tick(); setSection(id) }}><I className="w-4 h-4" />{t(en, ar)}</button>)}
      </div>
      {section === 'cards' && <Cards rev={rev} notify={notify} l={l} date={date} t={t} />}
      {section === 'photos' && <Photos notify={notify} />}
      {section === 'formulas' && <Formulas pin={pin} setPin={setPin} notify={notify} />}
      {section === 'backup' && <Backup notify={notify} />}
      <div className="panel p-3 flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 gold-ink shrink-0" strokeWidth={1.4} />
        <div className="flex-1 text-sm">
          <div className="font-semibold">{t('Face ID vault lock', 'قفل الخزنة بالوجه')}</div>
          <div className="text-xs" style={{ color: 'var(--muted)' }}>
            {bio.available
              ? t('Unlock with Face ID / biometrics. Your PIN always works as a fallback.', 'افتحي بالوجه / البصمة. رمزكِ يعمل دائماً كبديل.')
              : t('Biometrics are available in the iPhone & Android app. On this browser the vault stays protected by your PIN.', 'القفل الحيوي متاح في تطبيق الآيفون والأندرويد. في المتصفح تبقى الخزنة محمية برمزكِ.')}
          </div>
        </div>
        <button role="switch" aria-checked={bioLock} aria-label={t('Face ID vault lock', 'قفل الخزنة بالوجه')} className="chip !px-3" onClick={toggleBioLock}>
          {bioLock ? t('On', 'مفعّل') : t('Off', 'متوقف')}
        </button>
      </div>
    </div>
  )
}

type TFn = (en: string, ar: string) => string

function Cards({ rev, notify, l, date, t }: { rev: number; notify: Notify; l: ReturnType<typeof usePrefs>['l']; date: (d: string | number) => string; t: TFn }) {
  const [list, setList] = useState<vault.FolioEntry[]>([])
  const [open, setOpen] = useState<vault.FolioEntry | null>(null)
  const load = useCallback(() => { vault.listFolio().then(setList).catch(() => notify(t('Could not read the Vault.', 'تعذّرت قراءة الخزنة.'), 'error')) }, [notify, t])
  useEffect(load, [load, rev])
  if (open) return (
    <div className="space-y-3">
      <CardView card={open.card} verified={open.verified} approved={open.approved} onApprove={async () => { await vault.setApproved(open.id, true); setOpen({ ...open, approved: true }); load() }} />
      <div className="grid grid-cols-2 gap-2">
        <button className="btn" onClick={() => setOpen(null)}>{t('Back', 'رجوع')}</button>
        <button className="btn" style={{ color: '#d46a5a' }} onClick={async () => { await vault.removeFromFolio(open.id); setOpen(null); load() }}><Trash2 className="w-4 h-4" />{t('Remove', 'حذف')}</button>
      </div>
    </div>
  )
  if (!list.length) return <p className="panel p-5 text-sm text-center" style={{ color: 'var(--muted)' }}>{t('No saved cards yet. Scan a Maison QR and save it here.', 'لا توجد بطاقات محفوظة بعد. امسحي رمز QR لدار واحفظيه هنا.')}</p>
  return (
    <ul className="space-y-2">
      {list.map((e) => (
        <li key={e.id}><button className="panel w-full p-3 text-start flex items-center gap-3" onClick={() => { void haptics.tap(); setOpen(e) }}>
          <span className="flex-1"><span className="block font-semibold">{e.card.body.maison.name}</span><span className="block text-xs" style={{ color: 'var(--muted)' }}>{l(TEMPLATES[e.card.body.t].name)} · {date(e.savedAt)}</span></span>
          <span className="text-xs" style={{ color: e.verified ? 'var(--sage-ink)' : '#d46a5a' }}>{e.verified ? t('Sealed', 'مختوم') : t('Altered', 'معدّل')}</span>
        </button></li>
      ))}
    </ul>
  )
}

function Photos({ notify }: { notify: Notify }) {
  const { t } = usePrefs()
  const [ref, setRef] = useState('')
  const [metas, setMetas] = useState<PhotoMeta[]>([])
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const load = useCallback(async () => {
    const m = await listPrivatePhotos(); setMetas(m)
    const out: Record<string, string> = {}
    for (const x of m) { const u = await readPrivatePhoto(x.file); if (u) out[x.file] = u }
    setThumbs(out)
  }, [])
  useEffect(() => { load().catch(() => undefined) }, [load])
  async function shoot(kind: PhotoKind) {
    void haptics.tap()
    const r = await capturePrivatePhoto()
    if (!r.ok) { if (r.reason !== 'cancelled') notify(r.reason === 'denied' ? t('Camera access was denied.', 'تم رفض الوصول إلى الكاميرا.') : t('Capture failed.', 'فشل الالتقاط.'), 'error'); return }
    await savePrivatePhoto(ref || 'fitting', kind, r.base64)
    void haptics.success(); await load()
  }
  return (
    <div className="space-y-3">
      <p className="text-xs flex gap-2" style={{ color: 'var(--muted)' }}><Lock className="w-4 h-4 shrink-0" />{t('Captured into app-private storage only. Never saved to your photo library, never uploaded.', 'تُحفظ في تخزين التطبيق الخاص فقط. لا تُحفظ في مكتبة الصور ولا تُرفع أبدًا.')}</p>
      <div><label className="lbl">{t('Reference (client / fitting)', 'المرجع (العميل / البروفة)')}</label><input className="input" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="fitting-01" /></div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-gold" onClick={() => shoot('before')}><CameraIcon className="w-4 h-4" />{t('Before', 'قبل')}</button>
        <button className="btn btn-gold" onClick={() => shoot('after')}><CameraIcon className="w-4 h-4" />{t('After', 'بعد')}</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {metas.map((m) => (
          <div key={m.file} className="crisp overflow-hidden relative">
            {thumbs[m.file] ? <img src={thumbs[m.file]} alt={`${m.ref} ${m.kind}`} className="w-full aspect-[3/4] object-cover" /> : <div className="aspect-[3/4]" />}
            <div className="p-2 text-xs flex items-center justify-between"><span>{m.ref} · {m.kind === 'before' ? t('Before', 'قبل') : t('After', 'بعد')}</span>
              <button aria-label="delete" onClick={async () => { await deletePrivatePhoto(m.file); await load() }}><Trash2 className="w-4 h-4" /></button></div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Formulas({ pin, setPin, notify }: { pin: string | null; setPin: (p: string | null) => void; notify: Notify }) {
  const { t, date } = usePrefs()
  const [items, setItems] = useState<vault.FormulaPlain[]>([])
  const [ref, setRef] = useState('')
  const [text, setText] = useState('')
  const [err, setErr] = useState(false)
  const load = useCallback(async (p: string) => setItems(await vault.listFormulas(p)), [])
  useEffect(() => { if (pin) load(pin).catch(() => undefined) }, [pin, load])
  if (!pin) return (
    <div className="text-center"><KeyRound className="w-6 h-6 mx-auto gold-ink" /><p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{t('Enter your PIN to open the Formula Vault.', 'أدخلي رمزكِ لفتح خزنة التركيبات.')}</p>
      <PinPad error={err} onComplete={async (p) => { if (await vault.unlockPin(p)) { setErr(false); setPin(p) } else { setErr(true); void haptics.warning() } }} /></div>
  )
  return (
    <div className="space-y-3">
      <div className="panel p-3 space-y-2">
        <div><label className="lbl">{t('Client / reference', 'العميل / المرجع')}</label><input className="input" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
        <div><label className="lbl">{t('Bespoke perfume notes / colour formula', 'نوتات العطر / تركيبة اللون')}</label><textarea className="input" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <button className="btn btn-gold btn-block" disabled={!text.trim()} onClick={async () => { void haptics.tap(); await vault.addFormula(pin, ref.trim() || '—', text.trim()); setRef(''); setText(''); await load(pin); void haptics.success(); notify(t('Encrypted and saved.', 'تم التشفير والحفظ.')) }}><Plus className="w-4 h-4" />{t('Encrypt & save', 'تشفير وحفظ')}</button>
      </div>
      {items.map((f) => (
        <div key={f.id} className="crisp p-3 text-sm"><div className="flex justify-between"><b>{f.ref}</b><span className="muted text-xs">{date(f.createdAt)}</span></div>
          <p className="whitespace-pre-wrap mt-1">{f.text}</p>
          <button className="text-xs mt-2" style={{ color: '#d46a5a' }} onClick={async () => { await vault.deleteFormula(f.id); await load(pin) }}>{t('Delete', 'حذف')}</button></div>
      ))}
    </div>
  )
}

function Backup({ notify }: { notify: Notify }) {
  const { t } = usePrefs()
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  async function exportIt() {
    void haptics.tap(); setBusy(true)
    try {
      const data = await createEncryptedBackup(pass)
      const r = await shareFile({ filename: `cireve-${new Date().toISOString().slice(0, 10)}.cireve`, mime: 'application/json', data, title: t('CIREVE encrypted backup', 'نسخة CIREVE مشفّرة') })
      if (r === 'failed') notify(t('Could not share the backup.', 'تعذّرت مشاركة النسخة.'), 'error'); else if (r === 'shared') void haptics.success()
    } catch (e) { notify(String((e as Error).message), 'error') } finally { setBusy(false) }
  }
  async function importIt(file: File) {
    setBusy(true)
    try {
      const r = await restoreEncryptedBackup(await file.text(), pass)
      notify(t(`Restored ${r.folio} cards, ${r.formulas} formulas.`, `تمت استعادة ${r.folio} بطاقات و${r.formulas} تركيبات.`)); void haptics.success()
    } catch (e) { void haptics.warning(); notify(String((e as Error).message), 'error') } finally { setBusy(false) }
  }
  return (
    <div className="panel p-4 space-y-3">
      <p className="text-xs" style={{ color: 'var(--muted)' }}>{t('Your cards, Maison key and encrypted formulas are sealed with a passphrase (AES-256) before they leave the app. Private photos stay on this device and are not included.', 'تُغلَّف بطاقاتك ومفتاح الدار وتركيباتك بعبارة مرور (AES-256) قبل خروجها من التطبيق. الصور الخاصة تبقى على هذا الجهاز ولا تُضمَّن.')}</p>
      <div><label className="lbl">{t('Passphrase (6+ characters)', 'عبارة المرور (٦ أحرف فأكثر)')}</label><input className="input" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" /></div>
      <button className="btn btn-gold btn-block" disabled={busy || pass.length < 6} onClick={exportIt}><Download className="w-4 h-4" />{t('Export encrypted .cireve', 'تصدير .cireve مشفّر')}</button>
      <label className={`btn btn-block ${pass.length < 6 || busy ? 'opacity-50 pointer-events-none' : ''}`}><Upload className="w-4 h-4" />{t('Restore from .cireve', 'استعادة من .cireve')}
        <input type="file" hidden accept=".cireve,application/json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importIt(f) }} /></label>
    </div>
  )
}
