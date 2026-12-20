import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera as CameraIcon, Image as ImageIcon, ClipboardPaste, Video, BookmarkPlus, ShieldAlert } from 'lucide-react'
import { usePrefs } from '../i18n'
import CardView from '../components/CardView'
import WaxEnvelope from '../components/WaxEnvelope'
import * as vault from '../core/lib/vault'
import type { SignedCard } from '../core/lib/types'
import { photoForQr } from '../native/camera'
import { decodeQrFromImage, decodeQrPixels, parseScan } from '../native/scan'
import * as haptics from '../native/haptics'
import type { Notify } from '../App'
import jsqrGuard from '../native/scanGuard'

export default function Scan({ notify, onSaved, goVault }: { notify: Notify; onSaved: () => void; goVault: () => void }) {
  const { t } = usePrefs()
  const [result, setResult] = useState<{ card: SignedCard; verified: boolean } | null>(null)
  const [opened, setOpened] = useState(false)
  const [live, setLive] = useState(false)
  const [paste, setPaste] = useState('')
  const [saved, setSaved] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const raf = useRef(0)

  const handle = useCallback(async (text: string) => {
    const r = await parseScan(text)
    if (!r.ok) { void haptics.warning(); notify(r.reason === 'empty' ? t('Nothing to read.', 'لا يوجد ما يُقرأ.') : t('That is not a CIREVE card.', 'هذا ليس بطاقة CIREVE.'), 'error'); return false }
    setResult({ card: r.card, verified: r.verified }); setOpened(false); setSaved(false)
    if (!r.verified) void haptics.warning()
    return true
  }, [notify, t])

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current)
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
    setLive(false)
  }, [])
  useEffect(() => stop, [stop])

  async function startLive() {
    void haptics.tap()
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      stream.current = s; setLive(true)
      await new Promise((r) => setTimeout(r, 50))
      const v = video.current!; v.srcObject = s; v.setAttribute('playsinline', 'true'); await v.play()
      const c = document.createElement('canvas'); const ctx = c.getContext('2d', { willReadFrequently: true })!
      const tick = async () => {
        if (!stream.current) return
        if (v.readyState >= 2 && v.videoWidth) {
          const k = Math.min(1, 720 / v.videoWidth); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k)
          ctx.drawImage(v, 0, 0, c.width, c.height)
          const txt = decodeQrPixels(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height)
          if (txt && jsqrGuard.accept(txt) && (await handle(txt))) { stop(); return }
        }
        raf.current = requestAnimationFrame(tick)
      }
      raf.current = requestAnimationFrame(tick)
    } catch { stop(); notify(t('Camera unavailable — take a photo of the QR instead.', 'الكاميرا غير متاحة — التقطي صورة للرمز بدلاً من ذلك.'), 'error') }
  }

  async function photo(source: 'camera' | 'library') {
    void haptics.tap()
    const p = await photoForQr(source)
    if (!p.ok) { if (p.reason !== 'cancelled') notify(p.reason === 'denied' ? t('Camera / photo access was denied.', 'تم رفض الوصول إلى الكاميرا / الصور.') : t('Could not read the photo.', 'تعذّرت قراءة الصورة.'), 'error'); return }
    const text = await decodeQrFromImage(p.dataUrl)
    if (!text) { void haptics.warning(); notify(t('No QR code found in that photo.', 'لم يُعثر على رمز QR في الصورة.'), 'error'); return }
    await handle(text)
  }

  async function save() {
    if (!result) return
    void haptics.tap()
    await vault.saveToFolio(result.card, result.verified)
    setSaved(true); onSaved(); void haptics.success()
    notify(t('Saved to your Vault.', 'تم الحفظ في خزنتك.'))
  }

  if (result) {
    const { card, verified } = result
    return (
      <div className="max-w-md mx-auto space-y-4">
        {verified && !opened ? (
          <WaxEnvelope maison={card.body.maison} category={card.body.t} onOpened={() => setOpened(true)}><span /></WaxEnvelope>
        ) : (
          <>
            {!verified && <div className="flex items-center gap-2 p-3 rounded-lg text-sm" style={{ background: '#8a2b1f', color: '#fff' }}><ShieldAlert className="w-5 h-5 shrink-0" />{t('The seal is broken — this card was altered or is not genuine.', 'الختم مكسور — تم تعديل هذه البطاقة أو أنها غير أصلية.')}</div>}
            <CardView card={card} verified={verified} />
            <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-gold" disabled={saved} onClick={save}><BookmarkPlus className="w-4 h-4" />{saved ? t('Saved', 'تم الحفظ') : t('Save to Vault', 'حفظ في الخزنة')}</button>
              <button className="btn" onClick={saved ? goVault : () => { void haptics.tap(); setResult(null) }}>{saved ? t('Open Vault', 'فتح الخزنة') : t('Scan another', 'مسح آخر')}</button>
            </div>
          </>
        )}
        {verified && !opened && <button className="btn btn-block" onClick={() => setResult(null)}>{t('Cancel', 'إلغاء')}</button>}
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div>
        <h1 className="font-display text-3xl gold-text">{t('Scan a Maison Seal', 'مسح ختم الدار')}</h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('Verified offline on this device — the signature never leaves it.', 'يُتحقَّق منه دون إنترنت على هذا الجهاز — التوقيع لا يغادره.')}</p>
      </div>
      {live ? (
        <div className="gold-frame"><div className="inner relative">
          <video ref={video} muted playsInline className="w-full aspect-square object-cover" />
          <div className="absolute inset-8 border-2 rounded-2xl pointer-events-none" style={{ borderColor: '#e8c988' }} />
        </div></div>
      ) : (
        <div className="panel aspect-square flex items-center justify-center"><CameraIcon className="w-14 h-14 gold-ink" strokeWidth={1} /></div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {live
          ? <button className="btn btn-block col-span-2" onClick={() => { void haptics.tap(); stop() }}>{t('Stop camera', 'إيقاف الكاميرا')}</button>
          : <button className="btn btn-gold btn-block col-span-2" onClick={startLive}><Video className="w-4 h-4" />{t('Scan with live camera', 'مسح بالكاميرا المباشرة')}</button>}
        <button className="btn btn-block" onClick={() => photo('camera')}><CameraIcon className="w-4 h-4" />{t('Take photo', 'التقاط صورة')}</button>
        <button className="btn btn-block" onClick={() => photo('library')}><ImageIcon className="w-4 h-4" />{t('Pick photo', 'اختيار صورة')}</button>
      </div>
      <div className="panel p-3 space-y-2">
        <label className="lbl"><ClipboardPaste className="inline w-3.5 h-3.5 me-1" />{t('Or paste the card link', 'أو الصقي رابط البطاقة')}</label>
        <input className="input num text-xs" dir="ltr" placeholder="https://cireve.com/p#…" value={paste} onChange={(e) => setPaste(e.target.value)} />
        <button className="btn btn-block" onClick={async () => { void haptics.tap(); if (await handle(paste)) setPaste('') }}>{t('Verify link', 'تحقق من الرابط')}</button>
      </div>
    </div>
  )
}
