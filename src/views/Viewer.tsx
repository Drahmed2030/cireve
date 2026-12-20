import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Download, Printer, FolderHeart, EyeOff, RotateCcw } from 'lucide-react'
import { usePrefs } from '../i18n'
import CardView from '../components/CardView'
import WaxEnvelope from '../components/WaxEnvelope'
import AnniversaryStrip from '../components/AnniversaryStrip'
import ShareBlock from '../components/ShareBlock'
import InstallPrompt from '../components/InstallPrompt'
import { verifyCard } from '../lib/crypto'
import { decodeCard, encodeCard, shareUrl } from '../lib/payload'
import { saveToFolio, setApproved, type FolioEntry } from '../lib/vault'
import { printCard, saveCardPng } from '../lib/export'
import type { SignedCard } from '../lib/types'

export default function Viewer() {
  const { t } = usePrefs()
  const hash = useLocation().hash.slice(1)
  const [card, setCard] = useState<SignedCard | null>(null)
  const [verified, setVerified] = useState(false)
  const [entry, setEntry] = useState<FolioEntry | null>(null)
  const [bad, setBad] = useState(false)
  const [paste, setPaste] = useState('')
  const [env, setEnv] = useState(1)
  const [opened, setOpened] = useState(false)
  const onOpened = useCallback(() => setOpened(true), [])
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    setBad(false); setCard(null); setEntry(null); setEnv((n) => n + 1); setOpened(false)
    if (!hash) return
    const c = decodeCard(hash)
    if (!c) { setBad(true); return }
    ;(async () => {
      const ok = await verifyCard(c)
      // Same-Origin Local Vault: auto-collect into the Private Occasion Folio (IndexedDB, this device only).
      let e: FolioEntry | null = null
      try { e = await saveToFolio(c, ok) } catch { /* storage unavailable (private mode) — card still viewable */ }
      if (!alive) return
      setCard(c); setVerified(ok); setEntry(e)
    })()
    return () => { alive = false }
  }, [hash])

  const open = useCallback((raw: string) => {
    const m = raw.match(/#(.+)$/)
    window.location.hash = m ? m[1] : raw.trim()
  }, [])

  if (!hash || bad) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-4xl">{bad ? t('This link could not be read', 'تعذّرت قراءة هذا الرابط') : t('Open a Maison card', 'افتحي بطاقة دار')}</h1>
        <p className="mt-3" style={{ color: 'var(--muted)' }}>{t('Paste a CIREVE card link below.', 'الصقي رابط بطاقة CIREVE أدناه.')}</p>
        <input className="input mt-6 num text-xs" dir="ltr" placeholder="https://cireve.com/p#…" value={paste} onChange={(e) => setPaste(e.target.value)} />
        <button className="btn btn-gold mt-4" disabled={!paste} onClick={() => open(paste)}>{t('Open card', 'فتح البطاقة')}</button>
      </div>
    )
  }
  if (!card) return <div className="max-w-xl mx-auto px-4 py-16 text-center" style={{ color: 'var(--muted)' }}>…</div>

  const canHide = !card.body.hp && !!card.sp
  let hideLink = ''
  try { if (canHide) hideLink = shareUrl(window.location.origin, encodeCard(card, { hidePrice: true })) } catch { /* ignore */ }
  const name = `cireve-${card.body.maison.name.replace(/\s+/g, '-').toLowerCase()}-${card.body.id}`

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <WaxEnvelope key={env} maison={card.body.maison} category={card.body.t} onOpened={onOpened}>
        <CardView
          ref={ref} card={card} verified={verified}
          approved={entry?.approved}
          onApprove={async () => { await setApproved(card.body.id, true); setEntry((e) => (e ? { ...e, approved: true } : e)) }}
        />
      </WaxEnvelope>

      {opened && <AnniversaryStrip body={card.body} occasion={undefined} />}

      {opened && <div className="flex gap-2 flex-wrap mt-5 justify-center">
        <button className="btn !text-xs" onClick={() => { setOpened(false); setEnv((n) => n + 1) }}><RotateCcw className="w-3.5 h-3.5" /> {t('Replay Envelope', 'إعادة الظرف')}</button>
        <button className="btn" onClick={() => ref.current && saveCardPng(ref.current, name)}><Download className="w-4 h-4" /> {t('Save as image', 'حفظ كصورة')}</button>
        <button className="btn" onClick={printCard}><Printer className="w-4 h-4" /> {t('Print / PDF', 'طباعة / PDF')}</button>
        <Link to="/folio" className="btn btn-gold"><FolderHeart className="w-4 h-4" /> {t('View full Occasion Folio', 'عرض مجلّد المناسبة الكامل')}</Link>
      </div>}

      {entry && <p className="text-center text-xs mt-4" style={{ color: 'var(--muted)' }}>{t('Saved privately on this device only.', 'حُفظت بشكل خاص على هذا الجهاز فقط.')}</p>}

      {opened && hideLink && (
        <div className="mt-6">
          <ShareBlock
            title={t('Share without price', 'مشاركة بدون سعر')}
            link={hideLink}
            message={t(`${card.body.maison.name} — my sealed card (price removed)`, `${card.body.maison.name} — بطاقتي المختومة (بدون سعر)`)}
          />
          <p className="text-xs mt-2 flex items-center gap-2" style={{ color: 'var(--muted)' }}><EyeOff className="w-3.5 h-3.5" />{t('Price, deposit and valuation are physically removed from this link — not just hidden.', 'السعر والعربون والتقييم محذوفة فعليًا من هذا الرابط — وليست مخفية فقط.')}</p>
        </div>
      )}

      <InstallPrompt active={!!entry} />
    </div>
  )
}
