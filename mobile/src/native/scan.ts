import jsQR from 'jsqr'
import { decodeCard } from '../core/lib/payload'
import { verifyCard } from '../core/lib/crypto'
import type { SignedCard } from '../core/lib/types'

/** Pulls the card payload out of a scanned/pasted string: full URL, `cireve://` link, bare `#fragment`, or raw payload. */
export function extractPayload(input: string): string | null {
  const s = (input ?? '').trim()
  if (!s) return null
  const hash = s.indexOf('#')
  if (hash >= 0) return s.slice(hash + 1) || null
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return null // some other URL with no fragment
  return /^[A-Za-z0-9+\-$]+$/.test(s) ? s : null // LZString "EncodedURIComponent" alphabet
}

export type ScanOutcome =
  | { ok: true; card: SignedCard; verified: boolean }
  | { ok: false; reason: 'empty' | 'not-cireve' }

/** Parses a scanned QR / pasted link and verifies the Ed25519 / ECDSA seal fully offline. */
export async function parseScan(input: string): Promise<ScanOutcome> {
  if (!input?.trim()) return { ok: false, reason: 'empty' }
  const payload = extractPayload(input)
  const card = payload ? decodeCard(payload) : null
  if (!card) return { ok: false, reason: 'not-cireve' }
  return { ok: true, card, verified: await verifyCard(card) }
}

/** Decodes a QR from raw RGBA pixels (shared by photo and live-video paths). */
export function decodeQrPixels(data: Uint8ClampedArray, width: number, height: number): string | null {
  const r = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' })
  return r?.data || null
}

/** Decodes a QR from an image data URL / URL using an offscreen canvas. */
export function decodeQrFromImage(src: string, maxSide = 1600): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k))
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return resolve(null)
      ctx.drawImage(img, 0, 0, w, h)
      resolve(decodeQrPixels(ctx.getImageData(0, 0, w, h).data, w, h))
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}
