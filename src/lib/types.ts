export type Lang = 'en' | 'ar'
export type L = { en: string; ar: string }

export type TemplateId = 'jewelry' | 'salon' | 'couture' | 'suits' | 'perfume' | 'limousine' | 'accessories'
export type CardValue = string | number

export interface Partner {
  name: string
  city: string
}

export interface CardBody {
  v: 1
  /** template id */
  t: TemplateId
  /** random card id */
  id: string
  /** issued-at, ms epoch */
  iat: number
  maison: { name: string; city: string; fp: string }
  /** schema-whitelisted structured text/specs only. Never photos, never vault formulas. */
  data: Record<string, CardValue>
  /** Quiet Atelier Circle (max 2) */
  circle?: Partner[]
  /** currency code for money fields (stripped with them) */
  cur?: string
  /** true when every financial field has been physically removed */
  hp?: true
}

export type SealAlg = 'Ed25519' | 'ECDSA-P256'

export interface SignedCard {
  body: CardBody
  /** signature over canonical(body), base64url */
  sig: string
  /** public key (raw), base64url */
  pk: string
  alg: SealAlg
  /** signature over canonical(stripPrices(body)) — lets a holder share a price-free card that still verifies */
  sp?: string
}

export type VerifyState = 'verified' | 'invalid'

export interface MaisonProfile {
  name: string
  city: string
  goldRate: number
  currency: string
  circle: Partner[]
}

export interface StoredKeys {
  alg: SealAlg
  publicRaw: string
  privateJwk: JsonWebKey
  fp: string
}
