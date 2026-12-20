import { describe, it, expect } from 'vitest'
import { CITIES, DIRECTORY } from '../../data/directory'
import { ownMaisonEntry, searchDirectory } from '../directory'
import { ALL_IDS } from '../../schemas/templates'

const names = (r: ReturnType<typeof searchDirectory>) => r.map((e) => e.name.en)

describe('directory integrity', () => {
  it('every url is https and has no placeholder', () => {
    for (const e of DIRECTORY) { expect(e.url, e.id).toMatch(/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i); expect(e.url).not.toMatch(/example|localhost/) }
  })
  it('ids are unique and no curated entry claims verified', () => {
    expect(new Set(DIRECTORY.map((e) => e.id)).size).toBe(DIRECTORY.length)
    expect(DIRECTORY.every((e) => e.status === 'curated')).toBe(true)
  })
  it('covers all 6 cities and all 7 categories', () => {
    for (const c of CITIES) expect(searchDirectory({ city: c.id }).length, c.id).toBeGreaterThan(0)
    for (const id of ALL_IDS) expect(searchDirectory({ category: id }).length, id).toBeGreaterThanOrEqual(3)
    for (const c of CITIES) for (const id of ['limousine', 'perfume', 'accessories'] as const) expect(searchDirectory({ city: c.id, category: id }).length, `${c.id}/${id}`).toBeGreaterThan(0)
  })
  it('has bilingual names and notes', () => {
    for (const e of DIRECTORY) { expect(e.name.ar.length).toBeGreaterThan(0); expect(e.note.en.length).toBeGreaterThan(0); expect(e.note.ar.length).toBeGreaterThan(0) }
  })
})

describe('searchDirectory', () => {
  it('filters by city', () => {
    const r = searchDirectory({ city: 'London' })
    expect(r.length).toBeGreaterThan(5)
    expect(r.every((e) => e.cities.includes('London'))).toBe(true)
    expect(names(r)).toContain('Huntsman Savile Row')
    expect(names(r)).not.toContain("L'azurde")
  })
  it('filters by category', () => {
    const r = searchDirectory({ category: 'limousine' })
    expect(r.every((e) => e.category === 'limousine')).toBe(true)
    expect(names(r)).toContain('Blacklane')
  })
  it('combines city + category', () => {
    expect(names(searchDirectory({ city: 'Riyadh', category: 'perfume' }))).toContain('Arabian Oud')
  })
  it('searches English names, case/punctuation-insensitive', () => {
    expect(names(searchDirectory({ q: 'PENHALIGON' }))).toContain("Penhaligon's")
    expect(names(searchDirectory({ q: 'van cleef' }))).toContain('Van Cleef & Arpels')
    expect(names(searchDirectory({ q: 'lazurde' }))).toContain("L'azurde")
  })
  it('searches Arabic names, cities and specialties', () => {
    expect(names(searchDirectory({ q: 'كارتييه' }))).toContain('Cartier')
    expect(names(searchDirectory({ q: 'عبدالصمد' }))).toContain('Abdul Samad Al Qurashi')
    const r = searchDirectory({ q: 'ميلانو' })
    expect(r.length).toBeGreaterThan(5)
    expect(r.every((e) => e.cities.includes('Milan'))).toBe(true)
  })
  it('searches specialty words and combines with filters', () => {
    expect(names(searchDirectory({ q: 'oud' }))).toContain('Arabian Oud')
    expect(names(searchDirectory({ q: 'دبي', category: 'limousine' }))).toContain('Blacklane')
    expect(searchDirectory({ q: 'zzzzzz' })).toEqual([])
  })
  it('empty query/all filters returns everything', () => {
    expect(searchDirectory({ q: '', city: 'all', category: 'all' })).toHaveLength(DIRECTORY.length)
  })
})

describe('ownMaisonEntry', () => {
  it('is the only verified source, without url or category', () => {
    const o = ownMaisonEntry({ name: 'Maison Aurelia', city: 'Riyadh' })!
    expect(o.status).toBe('verified'); expect(o.url).toBeUndefined(); expect(o.category).toBeNull()
    expect(ownMaisonEntry({ name: ' ', city: '' })).toBeNull()
  })
})
