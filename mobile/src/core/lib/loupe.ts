/**
 * 3D Atelier Loupe — pure valuation helper (zero server, zero PII).
 * Uses the same karat math as the Maison jewelry engine: fine gold = weight × karat / 24.
 * Platinum is valued on its own 950 fineness and its own rate per gram.
 */

export type LoupeMetal = '24K' | '21K' | '18K' | 'Platinum'
export type LoupePiece = 'ring' | 'bullion' | 'flacon'

export const LOUPE_METALS: LoupeMetal[] = ['24K', '21K', '18K', 'Platinum']
export const LOUPE_PIECES: LoupePiece[] = ['ring', 'bullion', 'flacon']

/** Saudi Riyal is pegged to the US Dollar at 3.75. */
export const SAR_PER_USD = 3.75

/** Indicative default rates (SAR per gram). The Maison edits them; nothing is fetched from a server. */
export const DEFAULT_GOLD_RATE_SAR = 312
export const DEFAULT_PLATINUM_RATE_SAR = 128

export const MIN_GRAMS = 0.5
export const MAX_GRAMS = 1000

export const PURITY: Record<LoupeMetal, number> = {
  '24K': 24 / 24,
  '21K': 21 / 24,
  '18K': 18 / 24,
  Platinum: 0.95,
}

export const FINENESS: Record<LoupeMetal, number> = { '24K': 999, '21K': 875, '18K': 750, Platinum: 950 }

const r2 = (x: number) => Math.round(x * 100) / 100
const r3 = (x: number) => Math.round(x * 1000) / 1000

export function clampGrams(g: number): number {
  if (!Number.isFinite(g)) return MIN_GRAMS
  return Math.min(MAX_GRAMS, Math.max(MIN_GRAMS, g))
}

export function isLoupeMetal(x: unknown): x is LoupeMetal {
  return typeof x === 'string' && (LOUPE_METALS as string[]).includes(x)
}

export interface LoupeValuationInput {
  metal: LoupeMetal
  grams: number
  /** SAR per gram of 24K gold */
  goldRateSar: number
  /** SAR per gram of pure platinum (defaults to the indicative rate) */
  platinumRateSar?: number
  /** optional making charge per gram, SAR */
  makingPerGramSar?: number
  /** optional VAT percent */
  vatRate?: number
}

export interface LoupeValuation {
  metal: LoupeMetal
  grams: number
  purity: number
  fineness: number
  /** grams of pure metal contained in the piece */
  fineGrams: number
  rateSar: number
  metalValueSar: number
  makingSar: number
  vatSar: number
  totalSar: number
  totalUsd: number
  perGramSar: number
}

export function valueLoupePiece(input: LoupeValuationInput): LoupeValuation {
  const metal = isLoupeMetal(input.metal) ? input.metal : '24K'
  const grams = clampGrams(input.grams)
  const purity = PURITY[metal]
  const rateRaw = metal === 'Platinum' ? (input.platinumRateSar ?? DEFAULT_PLATINUM_RATE_SAR) : input.goldRateSar
  const rateSar = Number.isFinite(rateRaw) && rateRaw > 0 ? rateRaw : 0
  const making = Number.isFinite(input.makingPerGramSar) && (input.makingPerGramSar ?? 0) > 0 ? (input.makingPerGramSar as number) : 0
  const vat = Number.isFinite(input.vatRate) && (input.vatRate ?? 0) > 0 ? (input.vatRate as number) : 0
  const fineGrams = grams * purity
  const metalValueSar = r2(fineGrams * rateSar)
  const makingSar = r2(grams * making)
  const vatSar = r2((metalValueSar + makingSar) * (vat / 100))
  const totalSar = r2(metalValueSar + makingSar + vatSar)
  return {
    metal,
    grams: r3(grams),
    purity: r3(purity),
    fineness: FINENESS[metal],
    fineGrams: r3(fineGrams),
    rateSar,
    metalValueSar,
    makingSar,
    vatSar,
    totalSar,
    totalUsd: r2(totalSar / SAR_PER_USD),
    perGramSar: r2(grams > 0 ? totalSar / grams : 0),
  }
}

/* ---------- 1-tap "Seal in Wax Envelope" bridge ---------- */

export const LOUPE_DRAFT_KEY = 'cireve.loupe.sealDraft'

export interface LoupeSealDraft {
  piece: LoupePiece
  metal: LoupeMetal
  grams: number
  goldRateSar: number
  platinumRateSar?: number
  totalSar: number
  at: number
}

const PIECE_NAME: Record<LoupePiece, { en: string; ar: string }> = {
  ring: { en: 'Atelier solitaire ring', ar: 'خاتم سوليتير من الأتيليه' },
  bullion: { en: 'Gold bullion bar / pendant', ar: 'سبيكة / تعليقة ذهب' },
  flacon: { en: 'Crystal niche perfume flacon', ar: 'قارورة عطر نيش كريستالية' },
}

/** Maps a Loupe inspection onto the existing jewelry card fields (sale mode). */
export function draftToJewelryData(d: LoupeSealDraft): Record<string, string | number> {
  const name = PIECE_NAME[d.piece] ?? PIECE_NAME.ring
  const platinum = d.metal === 'Platinum'
  const piece = platinum ? `Platinum 950 · ${name.en} · ${name.ar}` : `${d.metal} · ${name.en} · ${name.ar}`
  const rate = platinum ? (d.platinumRateSar ?? DEFAULT_PLATINUM_RATE_SAR) : d.goldRateSar
  return {
    mode: 'sale',
    newPiece: piece,
    newWeight: clampGrams(d.grams),
    // Platinum has no karat; the card records it as the piece name and prices it at the platinum rate.
    newKarat: platinum ? '24' : d.metal.replace('K', ''),
    rateSell: rate,
    rateBuy: d.goldRateSar,
  }
}

export function saveLoupeDraft(d: LoupeSealDraft): boolean {
  try { sessionStorage.setItem(LOUPE_DRAFT_KEY, JSON.stringify(d)); return true } catch { return false }
}

/** Reads and clears the pending draft (one-shot hand-off to the seal flow). */
export function takeLoupeDraft(): LoupeSealDraft | null {
  try {
    const raw = sessionStorage.getItem(LOUPE_DRAFT_KEY)
    if (!raw) return null
    sessionStorage.removeItem(LOUPE_DRAFT_KEY)
    const d = JSON.parse(raw) as Partial<LoupeSealDraft>
    if (!isLoupeMetal(d.metal) || typeof d.grams !== 'number' || typeof d.goldRateSar !== 'number') return null
    const piece: LoupePiece = d.piece && (LOUPE_PIECES as string[]).includes(d.piece) ? d.piece : 'ring'
    return { ...d, piece, metal: d.metal, grams: clampGrams(d.grams), goldRateSar: d.goldRateSar, totalSar: d.totalSar ?? 0, at: d.at ?? Date.now() }
  } catch { return null }
}
