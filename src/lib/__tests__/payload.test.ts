import { describe, it, expect } from 'vitest'
import LZString from 'lz-string'
import { generateMaisonKeys, verifyCard } from '../crypto'
import { buildBody, issueCard, encodeCard, decodeCard, stripPrices, shareUrl } from '../payload'
import { ALL_IDS, TEMPLATES, demoData, financialKeys } from '../../schemas/templates'
import { withDerived } from '../compute'

const profile = { name: 'Maison Aurelia', city: 'Riyadh', circle: [{ name: 'Atelier Noor', city: 'Riyadh' }], currency: 'SAR' }
const decodedJson = (payload: string) => LZString.decompressFromEncodedURIComponent(payload)!

describe('hidePrice physically strips financial fields', () => {
  it.each(ALL_IDS)('%s: no financial key or value survives in the link', async (id) => {
    const keys = await generateMaisonKeys()
    const full = withDerived(id, demoData(id))
    const body = buildBody(id, full, profile, keys.fp)
    const card = await issueCard(keys, body)
    const fin = financialKeys(id)
    expect(fin.length).toBeGreaterThan(0)

    const payload = encodeCard(card, { hidePrice: true })
    const json = decodedJson(payload)
    const decoded = decodeCard(payload)!

    for (const k of fin) {
      expect(Object.keys(decoded.body.data)).not.toContain(k)
      expect(json).not.toContain(`"${k}"`)
    }
    // values (price, deposit, net difference ...) are gone too, not merely renamed
    for (const k of fin) {
      const v = body.data[k]
      if (typeof v === 'number' && String(v).length >= 4) expect(json).not.toContain(String(v))
    }
    expect(decoded.body.hp).toBe(true)
    expect(json).not.toContain('"cur"')
    expect(json).not.toContain('SAR')
    // everything non-financial is preserved
    const kept = Object.keys(body.data).filter((k) => !fin.includes(k))
    expect(Object.keys(decoded.body.data).sort()).toEqual(kept.sort())
    // the price-free card still carries a valid Maison Seal
    expect(await verifyCard(decoded)).toBe(true)
    // and the sp (price-free signature) is not duplicated in the stripped link
    expect(decoded.sp).toBeUndefined()
  })

  it('full link carries the prices; stripped link is a different payload', async () => {
    const keys = await generateMaisonKeys()
    const card = await issueCard(keys, buildBody('couture', demoData('couture'), profile, keys.fp))
    const full = decodedJson(encodeCard(card))
    expect(full).toContain('"price":18500')
    expect(full).toContain('"deposit":9000')
    const stripped = decodedJson(encodeCard(card, { hidePrice: true }))
    expect(stripped).not.toContain('18500')
    expect(stripped).not.toContain('9000')
    expect(encodeCard(card)).not.toBe(encodeCard(card, { hidePrice: true }))
  })

  it('removes unknown price-like keys defensively and re-stripping is idempotent', async () => {
    const keys = await generateMaisonKeys()
    const body = buildBody('suits', demoData('suits'), profile, keys.fp)
    body.data.extraDepositAmount = 1234
    const s = stripPrices(body)
    expect(s.data.extraDepositAmount).toBeUndefined()
    expect(stripPrices(s)).toEqual(s)
  })

  it('hide-price works on an already price-free card and on a tampered card fails the seal', async () => {
    const keys = await generateMaisonKeys()
    const card = await issueCard(keys, buildBody('perfume', demoData('perfume'), profile, keys.fp))
    const once = decodeCard(encodeCard(card, { hidePrice: true }))!
    const twice = decodeCard(encodeCard(once, { hidePrice: true }))!
    expect(await verifyCard(twice)).toBe(true)
    twice.body.data.scent = 'Fake'
    expect(await verifyCard(twice)).toBe(false)
  })
})

describe('zero photo / formula leakage into share URLs', () => {
  it('salon formula (vault-only field) never enters the card or the URL', async () => {
    const keys = await generateMaisonKeys()
    const raw = demoData('salon')
    const secret = String(raw.formula)
    expect(secret.length).toBeGreaterThan(5)
    const body = buildBody('salon', raw, profile, keys.fp)
    expect(body.data.formula).toBeUndefined()
    const card = await issueCard(keys, body)
    for (const hide of [false, true]) {
      const payload = encodeCard(card, { hidePrice: hide })
      const json = decodedJson(payload)
      expect(json).not.toContain(secret)
      expect(json).not.toContain('7.1 + 8.34')
      expect(shareUrl('https://cireve.com', payload)).not.toContain(secret)
    }
  })

  it('drops unknown keys such as photos at build time', async () => {
    const keys = await generateMaisonKeys()
    const raw = { ...demoData('couture'), beforePhoto: 'data:image/jpeg;base64,AAAA', afterPhoto: 'data:image/jpeg;base64,BBBB' }
    const body = buildBody('couture', raw as never, profile, keys.fp)
    expect(JSON.stringify(body)).not.toMatch(/photo|data:image/i)
  })

  it('refuses to encode a card that smuggles photo data or formula keys', async () => {
    const keys = await generateMaisonKeys()
    const body = buildBody('salon', demoData('salon'), profile, keys.fp)
    const card = await issueCard(keys, body)
    const bad1 = structuredClone(card)
    bad1.body.data.beforePhoto = 'x'
    expect(() => encodeCard(bad1)).toThrow()
    const bad2 = structuredClone(card)
    bad2.body.data.note = 'data:image/png;base64,iVBOR'
    expect(() => encodeCard(bad2)).toThrow()
    const bad3 = structuredClone(card)
    bad3.body.data.formula = '7.1'
    expect(() => encodeCard(bad3)).toThrow()
  })

  it('no template exposes a vault field through cardKeys', () => {
    for (const id of ALL_IDS) {
      for (const f of TEMPLATES[id].fields.filter((f) => f.vault)) {
        expect(buildBody(id, { [f.key]: 'SECRET' }, profile, 'fp').data[f.key]).toBeUndefined()
      }
    }
  })
})

describe('jewelry engine', () => {
  it('computes transparent trade-in math', () => {
    const d = withDerived('jewelry', demoData('jewelry'))
    // (42.5-1.2) * 21/24 * 312 = 11,274.9
    expect(d.oldValue).toBe(11274.9)
    expect(Number(d.netDifference)).toBeCloseTo(Number(d.newGoldValue) + Number(d.makingTotal) + Number(d.vatAmount) - 11274.9, 1)
  })
})

describe('decode', () => {
  it('rejects garbage', () => {
    expect(decodeCard('not-a-payload')).toBeNull()
    expect(decodeCard('')).toBeNull()
  })
})
