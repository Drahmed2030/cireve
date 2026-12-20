import { useState } from 'react'
import { Share, X } from 'lucide-react'
import { usePrefs } from '../i18n'

const isIosSafari = () => {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua)
}
const isStandalone = () => (navigator as unknown as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches

/** Subtle iOS Safari prompt shown after the first saved card (iOS evicts site data after 7 days unless installed). */
export default function InstallPrompt({ active, force = false }: { active: boolean; force?: boolean }) {
  const { t } = usePrefs()
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('cireve.a2hs') === '1' } catch { return false } })
  if (!active || hidden || (!force && (!isIosSafari() || isStandalone()))) return null
  const dismiss = () => { setHidden(true); try { localStorage.setItem('cireve.a2hs', '1') } catch { /* ignore */ } }
  return (
    <div className="panel p-4 flex items-start gap-3 mt-6" role="note">
      <Share className="w-5 h-5 mt-0.5 shrink-0" style={{ color: '#D4AF6A' }} strokeWidth={1.25} />
      <p className="text-sm flex-1 font-display italic text-[1.05rem]">
        {t('Add your Private Folio to your Home Screen to keep it permanently.', 'أضيفي مجلّدك الخاص إلى الشاشة الرئيسية للاحتفاظ به بشكل دائم.')}
        <span className="block not-italic font-sans text-xs opacity-70 mt-1">{t('Tap Share, then “Add to Home Screen”.', 'اضغطي مشاركة ثم «إضافة إلى الشاشة الرئيسية».')}</span>
      </p>
      <button onClick={dismiss} aria-label="dismiss" className="opacity-70 hover:opacity-100"><X className="w-4 h-4" /></button>
    </div>
  )
}
