import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_PLATINUM_RATE_SAR, LOUPE_DRAFT_KEY, SAR_PER_USD, clampGrams, draftToJewelryData,
  isLoupeMetal, saveLoupeDraft, takeLoupeDraft, valueLoupePiece, type LoupeSealDraft,
} from '../loupe'

// Minimal sessionStorage for the node test environment.
const store = new Map<string, string>()
;(globalThis as unknown as { sessionStorage: Storage }).sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)) },
  removeItem: (k: string) => { store.delete(k) },
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size },
} as Storage

describe('Atelier Loupe valuation', () => {
  it('values 24K at the full 24K rate', () => {
    const v = valueLoupePiece({ metal: '24K', grams: 10, goldRateSar: 300 })
    expect(v.fineGrams).toBe(10)
    expect(v.totalSar).toBe(3000)
    expect(v.fineness).toBe(999)
  })

  it('scales 21K and 18K by karat / 24', () => {
    expect(valueLoupePiece({ metal: '21K', grams: 10, goldRateSar: 300 }).totalSar).toBe(2625)
    expect(valueLoupePiece({ metal: '18K', grams: 10, goldRateSar: 300 }).totalSar).toBe(2250)
    expect(valueLoupePiece({ metal: '18K', grams: 10, goldRateSar: 300 }).fineness).toBe(750)
  })

  it('values platinum on 950 fineness and its own rate', () => {
    const v = valueLoupePiece({ metal: 'Platinum', grams: 10, goldRateSar: 300, platinumRateSar: 100 })
    expect(v.totalSar).toBe(950)
    expect(valueLoupePiece({ metal: 'Platinum', grams: 1, goldRateSar: 300 }).rateSar).toBe(DEFAULT_PLATINUM_RATE_SAR)
  })

  it('adds making charge and VAT', () => {
    const v = valueLoupePiece({ metal: '18K', grams: 10, goldRateSar: 300, makingPerGramSar: 20, vatRate: 15 })
    expect(v.metalValueSar).toBe(2250)
    expect(v.makingSar).toBe(200)
    expect(v.vatSar).toBe(367.5)
    expect(v.totalSar).toBe(2817.5)
  })

  it('converts SAR to USD at the 3.75 peg', () => {
    const v = valueLoupePiece({ metal: '24K', grams: 10, goldRateSar: 375 })
    expect(SAR_PER_USD).toBe(3.75)
    expect(v.totalUsd).toBe(1000)
  })

  it('clamps weight and ignores invalid rates', () => {
    expect(clampGrams(-4)).toBe(0.5)
    expect(clampGrams(5000)).toBe(1000)
    expect(clampGrams(Number.NaN)).toBe(0.5)
    expect(valueLoupePiece({ metal: '24K', grams: 10, goldRateSar: -5 }).totalSar).toBe(0)
    expect(isLoupeMetal('22K')).toBe(false)
    expect(isLoupeMetal('Platinum')).toBe(true)
  })
})

describe('Seal in Wax Envelope bridge', () => {
  beforeEach(() => store.clear())

  it('maps a gold inspection onto jewelry sale fields', () => {
    const d: LoupeSealDraft = { piece: 'ring', metal: '21K', grams: 6.4, goldRateSar: 312, totalSar: 1747.2, at: 1 }
    const data = draftToJewelryData(d)
    expect(data.mode).toBe('sale')
    expect(data.newKarat).toBe('21')
    expect(data.newWeight).toBe(6.4)
    expect(data.rateSell).toBe(312)
    expect(String(data.newPiece)).toContain('21K')
  })

  it('keeps platinum in the piece name and uses the platinum rate', () => {
    const data = draftToJewelryData({ piece: 'bullion', metal: 'Platinum', grams: 50, goldRateSar: 312, platinumRateSar: 130, totalSar: 6175, at: 1 })
    expect(String(data.newPiece)).toContain('Platinum 950')
    expect(data.rateSell).toBe(130)
  })

  it('hands the draft over exactly once', () => {
    expect(takeLoupeDraft()).toBeNull()
    expect(saveLoupeDraft({ piece: 'flacon', metal: '18K', grams: 12, goldRateSar: 312, totalSar: 2808, at: 2 })).toBe(true)
    expect(store.has(LOUPE_DRAFT_KEY)).toBe(true)
    const got = takeLoupeDraft()
    expect(got?.piece).toBe('flacon')
    expect(got?.metal).toBe('18K')
    expect(takeLoupeDraft()).toBeNull()
  })

  it('rejects a corrupt draft', () => {
    store.set(LOUPE_DRAFT_KEY, '{not json')
    expect(takeLoupeDraft()).toBeNull()
    store.set(LOUPE_DRAFT_KEY, JSON.stringify({ metal: '22K', grams: 3, goldRateSar: 1 }))
    expect(takeLoupeDraft()).toBeNull()
  })
})
