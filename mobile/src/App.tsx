import { useCallback, useEffect, useState } from 'react'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'
import { BookOpenText, Bell, Gem, Landmark, Languages, Moon, ScanLine, Store, Sun, X, type LucideIcon } from 'lucide-react'
import { usePrefs } from './i18n'
import { BrandMark } from './components/Brand'
import SignatureIntro from './components/SignatureIntro'
import AtelierLoupe3D from './components/AtelierLoupe3D'
import { takeLoupeDraft, type LoupeSealDraft } from './core/lib/loupe'
import * as vault from './core/lib/vault'
import Toast from './components/Toast'
import * as haptics from './native/haptics'
import { isNative } from './native/platform'
import Counter from './tabs/Counter'
import Scan from './tabs/Scan'
import Vault from './tabs/Vault'
import Rituals from './tabs/Rituals'
import Maisons from './tabs/Maisons'

export type TabId = 'counter' | 'scan' | 'vault' | 'rituals' | 'maisons'
export interface Notify { (msg: string, kind?: 'info' | 'error'): void }

const TABS: { id: TabId; icon: LucideIcon; en: string; ar: string }[] = [
  { id: 'counter', icon: Store, en: 'Counter', ar: 'الكاونتر' },
  { id: 'scan', icon: ScanLine, en: 'Scan', ar: 'المسح' },
  { id: 'vault', icon: BookOpenText, en: 'Vault', ar: 'الخزنة' },
  { id: 'rituals', icon: Bell, en: 'Rituals', ar: 'التذكيرات' },
  { id: 'maisons', icon: Landmark, en: 'Maisons', ar: 'الدور' },
]

export default function App() {
  const { t, lang, setLang, theme, setTheme } = usePrefs()
  const [tab, setTab] = useState<TabId>('counter')
  const [toast, setToast] = useState<{ msg: string; kind: 'info' | 'error' } | null>(null)
  const notify: Notify = useCallback((msg, kind = 'info') => setToast({ msg, kind }), [])
  const clearToast = useCallback(() => setToast(null), [])
  // The Vault is biometric-locked; the Scan tab can hand a verified card over to it.
  const [vaultRev, setVaultRev] = useState(0)
  const [loupe, setLoupe] = useState(false)
  const [loupeDraft, setLoupeDraft] = useState<LoupeSealDraft | null>(null)
  const [goldRate, setGoldRate] = useState<number | undefined>(undefined)
  useEffect(() => { if (loupe) vault.getProfile().then((p) => setGoldRate(p?.goldRate)).catch(() => undefined) }, [loupe])
  const bump = useCallback(() => setVaultRev((n) => n + 1), [])

  useEffect(() => {
    if (!isNative()) return
    void StatusBar.setStyle({ style: theme === 'day' ? Style.Light : Style.Dark }).catch(() => undefined)
    void StatusBar.setBackgroundColor({ color: theme === 'day' ? '#F9F5F0' : '#0F1115' }).catch(() => undefined)
  }, [theme])
  useEffect(() => { if (isNative()) void SplashScreen.hide().catch(() => undefined) }, [])

  const go = (id: TabId) => { setLoupe(false); if (id !== tab) { void haptics.tick(); setTab(id) } }
  const sealFromLoupe = () => {
    const d = takeLoupeDraft()
    setLoupeDraft(d)
    setLoupe(false)
    setTab('counter')
  }

  return (
    <div className="app">
      <SignatureIntro />
      <header className="app-head">
        <BrandMark size={32} />
        <span className="font-display text-xl tracking-[.28em] gold-text me-auto">CIREVE</span>
        <button className="btn !px-3 !py-1.5" aria-pressed={loupe} onClick={() => { void haptics.tap(); setLoupe((v) => !v) }} aria-label={t('3D Atelier Loupe', 'عدسة الأتيليه ثلاثية الأبعاد')} title={t('3D Atelier Loupe', 'عدسة الأتيليه ثلاثية الأبعاد')}>
          {loupe ? <X className="w-4 h-4" /> : <Gem className="w-4 h-4" />}
        </button>
        <button className="btn !px-3 !py-1.5" onClick={() => { void haptics.tap(); setLang(lang === 'en' ? 'ar' : 'en') }} aria-label="language"><Languages className="w-4 h-4" />{lang === 'en' ? 'ع' : 'EN'}</button>
        <button className="btn !px-3 !py-1.5" onClick={() => { void haptics.tap(); setTheme(theme === 'evening' ? 'day' : 'evening') }} aria-label={t('Day / Evening', 'نهاري / مسائي')}>
          {theme === 'evening' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>
      <main className="app-body" key={loupe ? 'loupe' : tab}>
        {loupe && <AtelierLoupe3D onSeal={sealFromLoupe} defaultGoldRate={goldRate} />}
        {!loupe && tab === 'counter' && <Counter notify={notify} loupeDraft={loupeDraft} onLoupeDraftUsed={() => setLoupeDraft(null)} />}
        {!loupe && tab === 'scan' && <Scan notify={notify} onSaved={bump} goVault={() => go('vault')} />}
        {!loupe && tab === 'vault' && <Vault notify={notify} rev={vaultRev} />}
        {!loupe && tab === 'rituals' && <Rituals notify={notify} rev={vaultRev} />}
        {!loupe && tab === 'maisons' && <Maisons notify={notify} />}
      </main>
      {toast && <Toast msg={toast.msg} kind={toast.kind} onDone={clearToast} />}
      <nav className="tabbar" role="tablist" aria-label="CIREVE">
        {TABS.map(({ id, icon: Icon, en, ar }) => (
          <button key={id} role="tab" aria-selected={tab === id} className="tab" onClick={() => go(id)}>
            <Icon className="w-6 h-6" strokeWidth={1.4} />
            <span>{t(en, ar)}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
