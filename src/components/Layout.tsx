import { Link, NavLink, Outlet } from 'react-router-dom'
import { Moon, Sun, Languages } from 'lucide-react'
import { usePrefs } from '../i18n'
import { BrandMark } from './Brand'
import SignatureIntro from './SignatureIntro'

export default function Layout() {
  const { t, lang, setLang, theme, setTheme } = usePrefs()
  const nav = 'text-sm px-3 py-1.5 rounded-full transition hover:text-[color:var(--gold-ink)]'
  const active = ({ isActive }: { isActive: boolean }) => `${nav} ${isActive ? 'text-[color:var(--gold-ink)]' : ''}`
  return (
    <div className="min-h-screen flex flex-col">
      <SignatureIntro />
      <header className="sticky top-0 z-20 backdrop-blur-md" style={{ background: 'var(--header)', borderBottom: '1px solid var(--line)' }}>
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-2">
          <Link to="/" className="flex items-center gap-3 me-auto">
            <BrandMark size={38} />
            <span className="font-display text-2xl tracking-[.28em] gold-text">CIREVE</span>
          </Link>
          <nav className="hidden sm:flex items-center">
            <NavLink to="/directory" className={active}>{t('Maisons', 'الدليل')}</NavLink>
            <NavLink to="/studio" className={active}>{t('Maison Studio', 'استوديو الدار')}</NavLink>
            <NavLink to="/loupe" className={active}>{t('3D Loupe', 'العدسة 3D')}</NavLink>
            <NavLink to="/folio" className={active}>{t('My Folio', 'مجلّدي')}</NavLink>
            <NavLink to="/pricing" className={active}>{t('Membership', 'الباقات')}</NavLink>
          </nav>
          <button className="btn !px-3 !py-2" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label="language">
            <Languages className="w-4 h-4" /> {lang === 'en' ? 'العربية' : 'EN'}
          </button>
          <button className="btn !px-3 !py-2" onClick={() => setTheme(theme === 'evening' ? 'day' : 'evening')} aria-label="theme" title={t('Day / Evening', 'نهاري / مسائي')}>
            {theme === 'evening' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
        <nav className="sm:hidden flex justify-center gap-2 pb-2">
          <NavLink to="/directory" className={active}>{t('Maisons', 'الدليل')}</NavLink>
            <NavLink to="/studio" className={active}>{t('Maison Studio', 'استوديو الدار')}</NavLink>
          <NavLink to="/loupe" className={active}>{t('3D Loupe', 'العدسة 3D')}</NavLink>
          <NavLink to="/folio" className={active}>{t('My Folio', 'مجلّدي')}</NavLink>
            <NavLink to="/pricing" className={active}>{t('Membership', 'الباقات')}</NavLink>
        </nav>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="py-10 text-center text-xs" style={{ color: 'var(--muted)', borderTop: '1px solid var(--line)' }}>
        <div className="font-display text-lg tracking-[.3em] gold-text">CIREVE</div>
        <p className="mt-2 max-w-xl mx-auto px-4">
          {t('Zero server. Zero PII. Every card lives in the link and on your device — nothing is ever uploaded.', 'بلا خادم. بلا بيانات شخصية. كل بطاقة تعيش في الرابط وعلى جهازك — لا يُرفع أي شيء.')}
        </p>
        <p className="mt-1 opacity-70">cireve.com · {t('A sister maison of TALARIVE', 'دار شقيقة لـ TALARIVE')}</p>
      </footer>
    </div>
  )
}
