import { useCallback, useEffect, useState } from 'react'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'
import { BookOpenText, Bell, Landmark, Languages, Moon, ScanLine, Store, Sun, type LucideIcon } from 'lucide-react'
import { usePrefs } from './i18n'
import { BrandMark } from './components/Brand'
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
  const bump = useCallback(() => setVaultRev((n) => n + 1), [])

  useEffect(() => {
    if (!isNative()) return
    void StatusBar.setStyle({ style: theme === 'day' ? Style.Light : Style.Dark }).catch(() => undefined)
    void StatusBar.setBackgroundColor({ color: theme === 'day' ? '#F9F5F0' : '#0F1115' }).catch(() => undefined)
  }, [theme])
  useEffect(() => { if (isNative()) void SplashScreen.hide().catch(() => undefined) }, [])

  const go = (id: TabId) => { if (id !== tab) { void haptics.tick(); setTab(id) } }

  return (
    <div className="app">
      <header className="app-head">
        <BrandMark size={32} />
        <span className="font-display text-xl tracking-[.28em] gold-text me-auto">CIREVE</span>
        <button className="btn !px-3 !py-1.5" onClick={() => { void haptics.tap(); setLang(lang === 'en' ? 'ar' : 'en') }} aria-label="language"><Languages className="w-4 h-4" />{lang === 'en' ? 'ع' : 'EN'}</button>
        <button className="btn !px-3 !py-1.5" onClick={() => { void haptics.tap(); setTheme(theme === 'evening' ? 'day' : 'evening') }} aria-label={t('Day / Evening', 'نهاري / مسائي')}>
          {theme === 'evening' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>
      <main className="app-body" key={tab}>
        {tab === 'counter' && <Counter notify={notify} />}
        {tab === 'scan' && <Scan notify={notify} onSaved={bump} goVault={() => go('vault')} />}
        {tab === 'vault' && <Vault notify={notify} rev={vaultRev} />}
        {tab === 'rituals' && <Rituals notify={notify} rev={vaultRev} />}
        {tab === 'maisons' && <Maisons notify={notify} />}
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
