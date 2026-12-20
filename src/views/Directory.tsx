import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ExternalLink, Search, Wand2, BadgeCheck, Compass, X } from 'lucide-react'
import { usePrefs } from '../i18n'
import TemplateIcon from '../components/TemplateIcon'
import { CITIES, type City, type DirectoryEntry } from '../data/directory'
import { ownMaisonEntry, searchDirectory } from '../lib/directory'
import { ALL_IDS, TEMPLATES } from '../schemas/templates'
import * as vault from '../lib/vault'
import type { TemplateId } from '../lib/types'

export function StatusBadge({ status }: { status: DirectoryEntry['status'] }) {
  const { t } = usePrefs()
  return status === 'verified'
    ? <span className="badge-dir inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full" style={{ background: 'var(--gold-ink)', color: 'var(--bg)' }}><BadgeCheck className="w-3 h-3" />{t('Sealed CIREVE Maison', 'دار مختومة بـ CIREVE')}</span>
    : <span className="inline-flex items-center text-[11px] px-2 py-0.5 rounded-full" style={{ border: '1px solid var(--line)', color: 'var(--muted)' }}>{t('Curated Directory', 'دليل مختار')}</span>
}

export function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="btn !py-1.5 !px-3 !text-xs whitespace-nowrap inline-flex items-center gap-1.5"
      style={on ? { borderColor: 'var(--gold-ink)', color: 'var(--gold-ink)', fontWeight: 600 } : undefined}>{children}</button>
  )
}

function Card({ e, city }: { e: DirectoryEntry; city: City | 'all' }) {
  const { t, l, lang } = usePrefs()
  const cityName = (c: City) => (lang === 'ar' ? CITIES.find((x) => x.id === c)!.ar : c)
  const cities = e.cities.length ? [...e.cities].sort((a) => (a === city ? -1 : 0)).slice(0, 3).map(cityName).join(' · ') + (e.cities.length > 3 ? ` +${e.cities.length - 3}` : '') : ''
  const other = lang === 'ar' ? e.name.en : e.name.ar
  return (
    <article className="panel p-5 flex flex-col wave-in">
      <div className="flex items-start gap-3">
        {e.category && <TemplateIcon name={TEMPLATES[e.category].icon} className="w-6 h-6 gold-ink shrink-0 mt-1" />}
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl leading-tight">{l(e.name)}</h3>
          {other !== l(e.name) && <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }} dir={lang === 'ar' ? 'ltr' : 'rtl'}>{other}</div>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <StatusBadge status={e.status} />
        {e.category && <span className="text-xs" style={{ color: 'var(--muted)' }}>{l(TEMPLATES[e.category].name)}</span>}
      </div>
      {cities && <div className="text-xs mt-2" style={{ color: 'var(--muted)' }}>{cities}</div>}
      <p className="text-sm mt-3 flex-1">{l(e.note)}</p>
      <div className="flex flex-wrap gap-2 mt-4">
        {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="btn !py-1.5 !text-xs"><ExternalLink className="w-3.5 h-3.5" />{t('Visit Official Site', 'زيارة الموقع الرسمي')}</a>}
        {e.category && <Link to={`/studio?t=${e.category}&demo=1`} className="btn btn-gold !py-1.5 !text-xs"><Wand2 className="w-3.5 h-3.5" />{t('Preview Card in Studio', 'معاينة البطاقة في الاستوديو')}</Link>}
      </div>
    </article>
  )
}

export default function Directory() {
  const { t, l, lang } = usePrefs()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const rawCity = params.get('city'); const rawCat = params.get('cat')
  const city: City | 'all' = CITIES.some((c) => c.id === rawCity) ? (rawCity as City) : 'all'
  const cat: TemplateId | 'all' = ALL_IDS.includes(rawCat as TemplateId) ? (rawCat as TemplateId) : 'all'
  const [own, setOwn] = useState<DirectoryEntry | null>(null)
  useEffect(() => { vault.getProfile().then((p) => setOwn(ownMaisonEntry(p))).catch(() => {}) }, [])

  const set = (k: string, v: string) => setParams((p) => { const n = new URLSearchParams(p); if (v === 'all' || !v) n.delete(k); else n.set(k, v); return n }, { replace: true })
  const results = useMemo(() => {
    const list = searchDirectory({ q, city, category: cat })
    const mine = own && (cat === 'all') && (city === 'all' || own.cities.includes(city)) && searchDirectory({ q }, [own]).length ? [own] : []
    return [...mine, ...list]
  }, [q, city, cat, own])

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="text-center max-w-2xl mx-auto">
        <Compass className="w-8 h-8 mx-auto gold-ink" strokeWidth={1.25} />
        <h1 className="font-display text-4xl sm:text-5xl mt-3">{t('Curated Maisons Directory', 'دليل الدور المختارة')}</h1>
        <p className="mt-3" style={{ color: 'var(--muted)' }}>{t('Discover renowned luxury houses across Riyadh, Jeddah, Dubai, London, Paris and Milan.', 'اكتشفي دور الفخامة العريقة في الرياض وجدة ودبي ولندن وباريس وميلانو.')}</p>
      </div>

      <div className="relative max-w-xl mx-auto mt-8">
        <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" />
        <input className="input !ps-10 !pe-10" value={q} onChange={(e) => { setQ(e.target.value); set('q', e.target.value) }}
          placeholder={t('Search house, city or specialty — English or العربية', 'ابحثي عن دار أو مدينة أو تخصص — العربية أو English')} aria-label={t('Search', 'بحث')} />
        {q && <button className="absolute top-1/2 -translate-y-1/2 end-3 opacity-60" aria-label="clear" onClick={() => { setQ(''); set('q', '') }}><X className="w-4 h-4" /></button>}
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t('City', 'المدينة')}>
          <Pill on={city === 'all'} onClick={() => set('city', 'all')}>{t('All', 'الكل')}</Pill>
          {CITIES.map((c) => <Pill key={c.id} on={city === c.id} onClick={() => set('city', c.id)}>{lang === 'ar' ? c.ar : c.id}</Pill>)}
        </div>
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t('Category', 'الفئة')}>
          <Pill on={cat === 'all'} onClick={() => set('cat', 'all')}>{t('All categories', 'كل الفئات')}</Pill>
          {ALL_IDS.map((id) => <Pill key={id} on={cat === id} onClick={() => set('cat', id)}><TemplateIcon name={TEMPLATES[id].icon} className="w-3.5 h-3.5" />{l(TEMPLATES[id].name)}</Pill>)}
        </div>
      </div>

      <p className="text-center text-xs mt-5" style={{ color: 'var(--muted)' }}>
        {results.length} {t('Maisons', 'دار')} · {t('Curated listings are independent luxury houses shown for discovery — not affiliated with CIREVE unless marked “Sealed CIREVE Maison”.', 'القوائم المختارة دور فخامة مستقلة للاستكشاف فقط — غير تابعة لـ CIREVE إلا إذا وُسمت «دار مختومة بـ CIREVE».')}
      </p>

      {results.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">{results.map((e) => <Card key={e.id} e={e} city={city} />)}</div>
      ) : (
        <p className="text-center mt-14" style={{ color: 'var(--muted)' }}>{t('No Maisons match. Try another city, category or word.', 'لا توجد دور مطابقة. جرّبي مدينة أو فئة أو كلمة أخرى.')}</p>
      )}
    </div>
  )
}
