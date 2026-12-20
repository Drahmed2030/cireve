import { CITIES, DIRECTORY, type City, type DirectoryEntry } from '../data/directory'
import type { MaisonProfile, TemplateId } from './types'

export interface DirectoryFilter {
  q?: string
  city?: City | 'all'
  category?: TemplateId | 'all'
}

/** Lowercase, strip Latin diacritics/Arabic tashkeel & tatweel, unify alef/ya/ta-marbuta forms. */
export function norm(s: string): string {
  return s
    .normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647')
    .replace(/[’'`´]/g, '').replace(/[&.\-–]/g, ' ')
    .toLowerCase().replace(/\s+/g, ' ').trim()
}

const arCity = (c: City) => CITIES.find((x) => x.id === c)!.ar

function haystack(e: DirectoryEntry): string {
  return norm([e.name.en, e.name.ar, e.note.en, e.note.ar, e.category ?? '', ...e.cities, ...e.cities.map(arCity)].join(' '))
}

/** Filter by city, category and a bilingual free-text query (every word must match). */
export function searchDirectory(filter: DirectoryFilter = {}, list: DirectoryEntry[] = DIRECTORY): DirectoryEntry[] {
  const words = norm(filter.q ?? '').split(' ').filter(Boolean)
  return list.filter((e) => {
    if (filter.city && filter.city !== 'all' && !e.cities.includes(filter.city)) return false
    if (filter.category && filter.category !== 'all' && e.category !== filter.category) return false
    if (!words.length) return true
    const h = haystack(e)
    return words.every((w) => h.includes(w))
  })
}

/** The Maison's own local profile as a Sealed entry (never claims a category or URL). */
export function ownMaisonEntry(p: Pick<MaisonProfile, 'name' | 'city'> | undefined | null): DirectoryEntry | null {
  if (!p || !p.name.trim()) return null
  const city = CITIES.find((c) => c.id.toLowerCase() === p.city.trim().toLowerCase() || c.ar === p.city.trim())?.id
  return {
    id: 'own-maison', name: { en: p.name.trim(), ar: p.name.trim() }, cities: city ? [city] : [], category: null, status: 'verified',
    note: { en: 'Your own Maison profile on this device.', ar: 'ملف داركِ على هذا الجهاز.' },
  }
}
