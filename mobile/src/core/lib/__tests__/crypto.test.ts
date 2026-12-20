import { describe, it, expect } from 'vitest'
import { generateMaisonKeys, verifyCard } from '../crypto'
import { buildBody, issueCard } from '../payload'
import { demoData } from '../../schemas/templates'
import type { SealAlg } from '../types'

const profile = { name: 'Maison Aurelia', city: 'Riyadh', circle: [] }

describe.each<SealAlg>(['Ed25519', 'ECDSA-P256'])('Maison Seal (%s)', (alg) => {
  it('signs and verifies a card', async () => {
    const keys = await generateMaisonKeys(alg)
    expect(keys.alg).toBe(alg)
    const card = await issueCard(keys, buildBody('jewelry', demoData('jewelry'), profile, keys.fp))
    expect(await verifyCard(card)).toBe(true)
  })

  it('detects tampering of a single digit, the maison name, or the key', async () => {
    const keys = await generateMaisonKeys(alg)
    const card = await issueCard(keys, buildBody('jewelry', demoData('jewelry'), profile, keys.fp))

    const weight = structuredClone(card)
    weight.body.data.oldWeight = 43.5 // 42.5 -> 43.5
    expect(await verifyCard(weight)).toBe(false)

    const price = structuredClone(card)
    price.body.data.netDifference = Number(price.body.data.netDifference) - 1
    expect(await verifyCard(price)).toBe(false)

    const name = structuredClone(card)
    name.body.maison.name = 'Maison Forgery'
    expect(await verifyCard(name)).toBe(false)

    const other = await generateMaisonKeys(alg)
    const swapped = { ...structuredClone(card), pk: other.publicRaw }
    expect(await verifyCard(swapped)).toBe(false)

    const noHp = structuredClone(card)
    noHp.body.hp = true
    expect(await verifyCard(noHp)).toBe(false)
  })
})

it('Ed25519 is used natively when available', async () => {
  const keys = await generateMaisonKeys()
  expect(keys.alg).toBe('Ed25519')
})
