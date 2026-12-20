import { useEffect, useMemo, useState } from 'react'
import { Check, ExternalLink, Plus, Search } from 'lucide-react'
import { usePrefs } from '../i18n'
import { CITIES, DIRECTORY, type City } from '../core/data/directory'
import { searchDirectory } from '../core/lib/directory'
import { ALL_IDS, TEMPLATES } from '../core/schemas/templates'
import * as vault from '../core/lib/vault'
import type { MaisonProfile, TemplateId } from '../core/lib/types'
import * as haptics from '../native/haptics'
import { addToCircle, MAX_CIRCLE } from '../native/circle'
import type { Notify } from '../App'

export default function Maisons({ notify }: { notify: Notify }) {
  const { t, l, lang } = usePrefs()
  const [q, setQ] = useState('')
  const [city, setCity] = useState<City | 'all'>('all')
  const [cat, setCat] = useState<TemplateId | 'all'>('all')
  const [profile, setProfile] = useState<MaisonProfile | null>(null)
  useEffect(() => { vault.getProfile().then((p) => setProfile(p ?? { name: '', city: '', goldRate: 312, currency: 'SAR', circle: [] })).catch(() => undefined) }, [])

  const list = useMemo(() => searchDirectory({ q, city, category: cat }), [q, city, cat])
  const inCircle = (name: string) => !!profile?.circle.some((p) => p.name === name)

  async function add(name: string, c: string) {
    if (!profile) return
    void haptics.tap()
    const r = addToCircle(profile, name, c)
    if (r.status === 'full') { void haptics.warning(); notify(t(`Your Atelier Circle holds ${MAX_CIRCLE} Maisons — tap a ticked Maison to remove it first.`, `تتسع دائرتك لـ ${MAX_CIRCLE} دور — المسي دارًا مُعلَّمة لإزالتها أولاً.`), 'error'); return }
    if (r.status === 'added') { await vault.saveProfile(r.profile); setProfile(r.profile); void haptics.success(); notify(t(`${name} added to your Atelier Circle.`, `أُضيفت ${name} إلى دائرة الأتيليه.`)) }
    if (r.status === 'removed') { await vault.saveProfile(r.profile); setProfile(r.profile); notify(t('Removed from your Atelier Circle.', 'أُزيلت من دائرة الأتيليه.')) }
  }

  return (
    <div className="max-w-md mx-auto space-y-3">
      <div>
        <h1 className="font-display text-3xl gold-text">{t('Maisons', 'الدور')}</h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{t(`${DIRECTORY.length} curated luxury houses · offline`, `${DIRECTORY.length} دارًا فاخرة مختارة · دون إنترنت`)}</p>
      </div>
      <div className="relative"><Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" /><input className="input !ps-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search a Maison…', 'ابحثي عن دار…')} /></div>
      <div className="chips">
        <button className="chip" aria-pressed={city === 'all'} onClick={() => { void haptics.tick(); setCity('all') }}>{t('All cities', 'كل المدن')}</button>
        {CITIES.map((c) => <button key={c.id} className="chip" aria-pressed={city === c.id} onClick={() => { void haptics.tick(); setCity(c.id) }}>{lang === 'ar' ? c.ar : c.id}</button>)}
      </div>
      <div className="chips">
        <button className="chip" aria-pressed={cat === 'all'} onClick={() => { void haptics.tick(); setCat('all') }}>{t('All categories', 'كل الفئات')}</button>
        {ALL_IDS.map((id) => <button key={id} className="chip" aria-pressed={cat === id} onClick={() => { void haptics.tick(); setCat(id) }}>{l(TEMPLATES[id].name).split(' & ')[0].split(' و')[0]}</button>)}
      </div>
      <ul className="space-y-2">
        {list.map((e) => {
          const on = inCircle(e.name.en)
          return (
            <li key={e.id} className="panel p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{l(e.name)}</div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}>{e.cities.map((c) => (lang === 'ar' ? CITIES.find((x) => x.id === c)!.ar : c)).join(' · ')}</div>
                <div className="text-xs mt-0.5">{l(e.note)}</div>
              </div>
              {e.url && <a className="p-2 opacity-70" href={e.url} target="_blank" rel="noopener noreferrer" aria-label="website"><ExternalLink className="w-4 h-4" /></a>}
              <button className={`btn !px-3 ${on ? 'btn-gold' : ''}`} aria-pressed={on} aria-label={t('Add to My Atelier Circle', 'إضافة إلى دائرة الأتيليه')} onClick={() => add(e.name.en, e.cities[0])}>
                {on ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </button>
            </li>
          )
        })}
        {!list.length && <li className="panel p-4 text-sm text-center" style={{ color: 'var(--muted)' }}>{t('No Maison matches.', 'لا توجد دار مطابقة.')}</li>}
      </ul>
      <p className="text-[11px] text-center" style={{ color: 'var(--muted)' }}>{t('Listed for discovery only — independent houses, not affiliated with CIREVE.', 'مُدرجة للاستكشاف فقط — دور مستقلة وغير تابعة لـ CIREVE.')}</p>
    </div>
  )
}
