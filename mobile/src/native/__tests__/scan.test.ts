import { describe, expect, it } from 'vitest'
import { extractPayload, parseScan } from '../scan'
import scanGuard from '../scanGuard'
import { generateMaisonKeys } from '../../core/lib/crypto'
import { buildBody, encodeCard, issueCard, shareUrl } from '../../core/lib/payload'
import { demoData } from '../../core/schemas/templates'
import { SHARE_ORIGIN } from '../config'

async function issue() {
  const keys = await generateMaisonKeys()
  const body = buildBody('jewelry', demoData('jewelry'), { name: 'Maison Aurelia', city: 'Riyadh', circle: [], currency: 'SAR' }, keys.fp)
  return issueCard(keys, body)
}

describe('QR payload parsing', () => {
  it('extracts the fragment from https and custom-scheme links', () => {
    expect(extractPayload('https://cireve.com/p#abc-DEF+$1')).toBe('abc-DEF+$1')
    expect(extractPayload('cireve://p#xyz')).toBe('xyz')
    expect(extractPayload('  #frag  ')).toBe('frag')
  })
  it('accepts a bare payload and rejects foreign URLs / junk', () => {
    expect(extractPayload('N4IgdghgtgpiBc')).toBe('N4IgdghgtgpiBc')
    expect(extractPayload('https://example.com/menu')).toBeNull()
    expect(extractPayload('hello world!')).toBeNull()
    expect(extractPayload('')).toBeNull()
  })
  it('verifies a genuine scanned card offline (full and price-free links)', async () => {
    const card = await issue()
    const full = await parseScan(shareUrl(SHARE_ORIGIN, encodeCard(card)))
    expect(full).toMatchObject({ ok: true, verified: true })
    const free = await parseScan(shareUrl(SHARE_ORIGIN, encodeCard(card, { hidePrice: true })))
    expect(free).toMatchObject({ ok: true, verified: true })
    if (free.ok) { expect(free.card.body.hp).toBe(true); expect(free.card.body.data.price).toBeUndefined() }
  })
  it('flags a tampered card as unverified', async () => {
    const card = await issue()
    const forged = { ...card, body: { ...card.body, data: { ...card.body.data, newWeight: 999 } } }
    const r = await parseScan(shareUrl(SHARE_ORIGIN, encodeCard(forged)))
    expect(r).toMatchObject({ ok: true, verified: false })
  })
  it('reports empty and non-CIREVE input', async () => {
    expect(await parseScan('   ')).toEqual({ ok: false, reason: 'empty' })
    expect(await parseScan('https://example.com/#nothing')).toEqual({ ok: false, reason: 'not-cireve' })
  })
})

describe('scan guard', () => {
  it('debounces the same QR within a second', () => {
    scanGuard.reset()
    expect(scanGuard.accept('a', 1000)).toBe(true)
    expect(scanGuard.accept('a', 1500)).toBe(false)
    expect(scanGuard.accept('a', 2100)).toBe(true)
    expect(scanGuard.accept('b', 2150)).toBe(true)
  })
})
