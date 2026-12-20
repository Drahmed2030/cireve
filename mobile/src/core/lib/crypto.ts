import { toB64u, fromB64u } from './b64'
import { canonical } from './canonical'
import type { CardBody, SealAlg, SignedCard, StoredKeys } from './types'

const subtle = () => globalThis.crypto.subtle
const enc = new TextEncoder()

const ECDSA_PARAMS = { name: 'ECDSA', namedCurve: 'P-256' } as const
const ECDSA_SIGN = { name: 'ECDSA', hash: 'SHA-256' } as const

async function tryEd25519(): Promise<CryptoKeyPair | null> {
  try {
    return (await subtle().generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
  } catch {
    return null
  }
}

/** Short, human-readable public key fingerprint (first 8 bytes of SHA-256, hex, grouped). */
export async function fingerprint(publicRaw: string): Promise<string> {
  const digest = new Uint8Array(await subtle().digest('SHA-256', fromB64u(publicRaw) as BufferSource))
  const hex = Array.from(digest.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('')
  return hex.replace(/(.{4})(?=.)/g, '$1-').toUpperCase()
}

/** Generates a Maison keypair: native Ed25519, falling back to ECDSA P-256 on older browsers. */
export async function generateMaisonKeys(forceAlg?: SealAlg): Promise<StoredKeys> {
  let alg: SealAlg = 'Ed25519'
  let pair = forceAlg === 'ECDSA-P256' ? null : await tryEd25519()
  if (!pair) {
    alg = 'ECDSA-P256'
    pair = (await subtle().generateKey(ECDSA_PARAMS, true, ['sign', 'verify'])) as CryptoKeyPair
  }
  const publicRaw = toB64u(await subtle().exportKey('raw', pair.publicKey))
  const privateJwk = await subtle().exportKey('jwk', pair.privateKey)
  return { alg, publicRaw, privateJwk, fp: await fingerprint(publicRaw) }
}

async function importPrivate(keys: StoredKeys): Promise<CryptoKey> {
  const algo = keys.alg === 'Ed25519' ? { name: 'Ed25519' } : ECDSA_PARAMS
  return subtle().importKey('jwk', keys.privateJwk, algo, false, ['sign'])
}

async function importPublic(alg: SealAlg, pk: string): Promise<CryptoKey> {
  const algo = alg === 'Ed25519' ? { name: 'Ed25519' } : ECDSA_PARAMS
  return subtle().importKey('raw', fromB64u(pk) as BufferSource, algo, false, ['verify'])
}

async function signBytes(keys: StoredKeys, body: CardBody): Promise<string> {
  const key = await importPrivate(keys)
  const algo = keys.alg === 'Ed25519' ? { name: 'Ed25519' } : ECDSA_SIGN
  return toB64u(await subtle().sign(algo, key, enc.encode(canonical(body))))
}

export async function signBody(keys: StoredKeys, body: CardBody, sp?: CardBody): Promise<SignedCard> {
  const card: SignedCard = { body, sig: await signBytes(keys, body), pk: keys.publicRaw, alg: keys.alg }
  if (sp) card.sp = await signBytes(keys, sp)
  return card
}

/** Verifies the seal. Any edit to any signed field (weight, price, dates, terms, maison name...) returns false. */
export async function verifyCard(card: SignedCard): Promise<boolean> {
  try {
    if (card.alg !== 'Ed25519' && card.alg !== 'ECDSA-P256') return false
    const key = await importPublic(card.alg, card.pk)
    const algo = card.alg === 'Ed25519' ? { name: 'Ed25519' } : ECDSA_SIGN
    const ok = await subtle().verify(algo, key, fromB64u(card.sig) as BufferSource, enc.encode(canonical(card.body)))
    if (!ok) return false
    // The maison fingerprint printed on the card must match the signing key.
    return card.body.maison.fp === (await fingerprint(card.pk))
  } catch {
    return false
  }
}
