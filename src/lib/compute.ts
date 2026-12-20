import type { CardValue } from './types'

const n = (v: CardValue | undefined) => {
  const x = typeof v === 'number' ? v : parseFloat(String(v ?? ''))
  return Number.isFinite(x) ? x : 0
}
const r2 = (x: number) => Math.round(x * 100) / 100

/** Jewelry trade-in math: the Maison's own transparent numbers, nothing hidden. */
export function computeJewelry(d: Record<string, CardValue>) {
  const netOldWeight = Math.max(0, n(d.oldWeight) - n(d.stoneDeduction))
  const oldValue = r2(netOldWeight * (n(d.oldKarat) / 24) * n(d.rateBuy))
  const newGoldValue = r2(n(d.newWeight) * (n(d.newKarat) / 24) * n(d.rateSell))
  const makingTotal = r2(n(d.newWeight) * n(d.makingPerGram))
  const vatAmount = r2((newGoldValue + makingTotal) * (n(d.vatRate) / 100))
  const newTotal = r2(newGoldValue + makingTotal + vatAmount)
  const tradeIn = d.mode !== 'sale'
  const netDifference = r2(tradeIn ? newTotal - oldValue : newTotal)
  return { oldValue: tradeIn ? oldValue : 0, newGoldValue, makingTotal, vatAmount, netDifference }
}

/** Fills derived fields for templates that have them. */
export function withDerived(id: string, d: Record<string, CardValue>): Record<string, CardValue> {
  if (id === 'jewelry') return { ...d, ...computeJewelry(d) }
  return d
}
