import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { verifyCard } from '../crypto'
import { buildBody, issueCard } from '../payload'
import { demoData } from '../../schemas/templates'
import * as v from '../vault'

const profile = { name: 'Maison Aurelia', city: 'Riyadh', circle: [], goldRate: 312, currency: 'SAR' }

beforeEach(async () => { await v.wipeAll() })

describe('PIN-locked formula vault', () => {
  it('encrypts at rest, rejects a wrong PIN and decrypts with the right one', async () => {
    await v.setupPin('4821')
    expect(await v.unlockPin('0000')).toBe(false)
    expect(await v.unlockPin('4821')).toBe(true)
    await v.addFormula('4821', 'Mrs. A', '7.1 + 8.34 · 20vol')
    await expect(v.listFormulas('1111')).rejects.toThrow()
    expect((await v.listFormulas('4821'))[0].text).toBe('7.1 + 8.34 · 20vol')
    const raw = JSON.stringify(await v.exportBackup('maison'))
    expect(raw).not.toContain('7.1 + 8.34')
    expect(raw).not.toContain('Mrs. A')
    await expect(v.setupPin('12')).rejects.toThrow()
  })
})

describe('.cireve backup round-trip', () => {
  it('restores folio, maison keys, issued cards, formulas and photos exactly', async () => {
    const keys = await v.ensureKeys()
    await v.saveProfile(profile)
    const card = await issueCard(keys, buildBody('salon', demoData('salon'), profile, keys.fp))
    await v.saveIssued({ id: card.body.id, card, createdAt: 1 })
    const f1 = await v.saveToFolio(card, await verifyCard(card))
    await v.setOccasionDate('2027-02-14')
    await v.setupPin('2468')
    await v.addFormula('2468', 'Client 7', 'gloss 9.02 · 35 min')
    await v.savePhoto(card.body.id, 'before', 'data:image/jpeg;base64,QUJD')

    const text = v.serializeBackup(await v.exportBackup('all'))
    await v.wipeAll()
    expect(await v.listFolio()).toHaveLength(0)
    expect(await v.getKeys()).toBeUndefined()

    const res = await v.importBackup(text)
    expect(res).toEqual({ folio: 1, issued: 1, formulas: 1, photos: 1 })

    const folio = await v.listFolio()
    expect(folio).toHaveLength(1)
    expect(folio[0].card).toEqual(f1.card)
    expect(folio[0].verified).toBe(true)
    expect(await v.getOccasionDate()).toBe('2027-02-14')
    expect(await v.getKeys()).toEqual(keys)
    expect(await v.getProfile()).toEqual(profile)
    expect(await v.listIssued()).toHaveLength(1)
    expect(await v.getPhoto(card.body.id, 'before')).toBe('data:image/jpeg;base64,QUJD')
    // restored key still signs seals that verify, and the vault still opens with the old PIN
    const again = await issueCard((await v.getKeys())!, buildBody('jewelry', demoData('jewelry'), profile, keys.fp))
    expect(await verifyCard(again)).toBe(true)
    expect((await v.listFormulas('2468'))[0].text).toBe('gloss 9.02 · 35 min')
  })

  it('folio-only scope carries no private key, formulas or photos', async () => {
    const keys = await v.ensureKeys()
    const card = await issueCard(keys, buildBody('couture', demoData('couture'), profile, keys.fp))
    await v.saveToFolio(card, true)
    const b = await v.exportBackup('folio')
    expect(b.maison).toBeUndefined()
    expect(JSON.stringify(b)).not.toContain('"d"') // no private JWK scalar
  })

  it('re-verifies seals on import: a forged file cannot mark a tampered card verified', async () => {
    const keys = await v.ensureKeys()
    const card = await issueCard(keys, buildBody('jewelry', demoData('jewelry'), profile, keys.fp))
    await v.saveToFolio(card, true)
    const b = await v.exportBackup('folio')
    b.folio!.entries[0].card.body.data.oldWeight = 99
    b.folio!.entries[0].verified = true
    await v.wipeAll()
    await v.importBackup(JSON.stringify(b))
    expect((await v.listFolio())[0].verified).toBe(false)
  })

  it('rejects non-.cireve input', async () => {
    await expect(v.importBackup('{"hello":1}')).rejects.toThrow()
    await expect(v.importBackup('garbage')).rejects.toThrow()
  })

  it('does not let a price-free copy overwrite a full card in the folio', async () => {
    const keys = await v.ensureKeys()
    const { stripPrices } = await import('../payload')
    const card = await issueCard(keys, buildBody('couture', demoData('couture'), profile, keys.fp))
    await v.saveToFolio(card, true)
    const free = { body: stripPrices(card.body), sig: card.sp!, pk: card.pk, alg: card.alg }
    await v.saveToFolio(free, true)
    expect((await v.listFolio())[0].card.body.data.price).toBe(18500)
  })
})
