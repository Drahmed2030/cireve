import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { L, Lang } from './core/lib/types'

export type Theme = 'evening' | 'day'
interface Prefs {
  lang: Lang
  theme: Theme
  setLang: (l: Lang) => void
  setTheme: (t: Theme) => void
  /** inline bilingual helper */
  t: (en: string, ar: string) => string
  l: (x: L) => string
  date: (iso: string | number) => string
  money: (n: number | string, cur?: string) => string
  isRtl: boolean
}

const Ctx = createContext<Prefs>(null as never)
export const usePrefs = () => useContext(Ctx)

const ls = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (ls('cireve.lang') as Lang) || (navigator.language?.startsWith('ar') ? 'ar' : 'en'))
  const [theme, setTheme] = useState<Theme>(() => (ls('cireve.theme') as Theme) || 'evening')

  useEffect(() => {
    const h = document.documentElement
    h.lang = lang
    h.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try { localStorage.setItem('cireve.lang', lang) } catch { /* private mode */ }
  }, [lang])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('cireve.theme', theme) } catch { /* private mode */ }
  }, [theme])

  const value = useMemo<Prefs>(() => {
    const loc = lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB'
    return {
      lang, theme, setLang, setTheme, isRtl: lang === 'ar',
      t: (en, ar) => (lang === 'ar' ? ar : en),
      l: (x) => x[lang],
      date: (iso) => {
        const d = typeof iso === 'number' ? new Date(iso) : new Date(iso.length === 10 ? iso + 'T00:00:00' : iso)
        return Number.isNaN(d.getTime()) ? String(iso) : new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' }).format(d)
      },
      money: (n, cur) => {
        const x = typeof n === 'number' ? n : parseFloat(n)
        const s = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(x)
        return cur ? `${s} ${cur}` : s
      },
    }
  }, [lang, theme])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
