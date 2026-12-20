import LZString from 'lz-string'
import { TEMPLATES, cardKeys, financialKeys } from '../schemas/templates'
import { signBody } from './crypto'
import { withDerived } from './compute'
import type { CardBody, CardValue, MaisonProfile, SignedCard, StoredKeys, TemplateId } from './types'

/** Defence in depth: any key that even smells financial is removed when Hide Price is on. */
const FINANCIAL_PATTERN = /price|deposit|rate|value|vat|balance|fee|cost|amount|net|total|making|currency/i
/** Keys that must never be in a shareable payload. */
const FORBIDDEN_KEY = /photo|image|picture|selfie|formula|blob|dataurl/i

function randomId(): string {
  const b = globalThis.crypto.getRandomValues(new Uint8Array(6))
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

/** Builds a card body from the template schema. Only whitelisted, non-vault fields survive. */
export function buildBody(
  templateId: TemplateId,
  raw: Record<string, CardValue>,
  profile: Pick<MaisonProfile, 'name' | 'city' | 'circle'> & { currency?: string },
  fp: string,
  now = Date.now(),
): CardBody {
  const allowed = new Set(cardKeys(templateId))
  const full = withDerived(templateId, raw)
  const data: Record<string, CardValue> = {}
  for (const [k, v] of Object.entries(full)) {
    if (!allowed.has(k)) continue
    if (v === '' || v === undefined || v === null) continue
    data[k] = v
  }
  const body: CardBody = {
    v: 1, t: templateId, id: randomId(), iat: now,
    maison: { name: profile.name.trim(), city: profile.city.trim(), fp },
    data,
  }
  if (profile.currency) body.cur = profile.currency
  const circle = profile.circle.filter((p) => p.name.trim()).slice(0, 2).map((p) => ({ name: p.name.trim(), city: p.city.trim() }))
  if (circle.length) body.circle = circle
  return body
}

/** Physically removes every price / deposit / valuation field. Never hides — deletes. */
export function stripPrices(body: CardBody): CardBody {
  const fin = new Set(financialKeys(body.t))
  const data: Record<string, CardValue> = {}
  for (const [k, v] of Object.entries(body.data)) {
    if (fin.has(k) || FINANCIAL_PATTERN.test(k)) continue
    data[k] = v
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { cur: _cur, ...rest } = body
  return { ...rest, data, hp: true }
}

export async function issueCard(keys: StoredKeys, body: CardBody): Promise<SignedCard> {
  return signBody(keys, body, stripPrices(body))
}

/** Throws if anything photo-, image- or formula-like is about to enter a share URL. */
export function assertNoLeak(card: SignedCard): void {
  const walk = (o: unknown) => {
    if (typeof o === 'string') {
      if (/^data:|base64,/i.test(o)) throw new Error('Refusing to share embedded binary/image data')
    } else if (o && typeof o === 'object') {
      for (const [k, v] of Object.entries(o)) {
        if (FORBIDDEN_KEY.test(k)) throw new Error(`Refusing to share forbidden field: ${k}`)
        walk(v)
      }
    }
  }
  walk(card)
}

export interface EncodeOptions {
  hidePrice?: boolean
}

/** Encodes a card into the compressed `#fragment` payload. With hidePrice the price-free variant is built. */
export function encodeCard(card: SignedCard, opts: EncodeOptions = {}): string {
  let out: SignedCard
  if (opts.hidePrice) {
    const body = stripPrices(card.body)
    const sig = card.body.hp ? card.sig : card.sp
    if (!sig) throw new Error('This card has no price-free seal; ask the Maison to re-issue it.')
    out = { body, sig, pk: card.pk, alg: card.alg }
  } else {
    out = card
  }
  assertNoLeak(out)
  return LZString.compressToEncodedURIComponent(JSON.stringify(out))
}

export function decodeCard(payload: string): SignedCard | null {
  try {
    const raw = LZString.decompressFromEncodedURIComponent(payload.replace(/^#/, ''))
    if (!raw) return null
    const c = JSON.parse(raw) as SignedCard
    if (!c || typeof c !== 'object' || !c.body || c.body.v !== 1) return null
    if (!(c.body.t in TEMPLATES)) return null
    if (typeof c.sig !== 'string' || typeof c.pk !== 'string' || !c.body.data || typeof c.body.data !== 'object') return null
    if (!c.body.maison || typeof c.body.maison.name !== 'string') return null
    return c
  } catch {
    return null
  }
}

export function shareUrl(origin: string, payload: string): string {
  return `${origin}/p#${payload}`
}

export function whatsappUrl(link: string, text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${link}`)}`
}
