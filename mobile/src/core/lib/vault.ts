import { createStore, get, set, del, entries, clear, type UseStore } from 'idb-keyval'
import { toB64u, fromB64u } from './b64'
import { generateMaisonKeys, verifyCard } from './crypto'
import type { MaisonProfile, SignedCard, StoredKeys } from './types'

/* ---------- stores: one IndexedDB database per concern, all same-origin, all local ---------- */
type StoreName = 'folio' | 'meta' | 'maison' | 'issued' | 'formulas' | 'photos'
const stores: Partial<Record<StoreName, UseStore>> = {}
const db = (n: StoreName): UseStore => (stores[n] ??= createStore(`cireve-${n}`, 'kv'))

export interface FolioEntry {
  id: string
  card: SignedCard
  savedAt: number
  verified: boolean
  /** client's own 1-tap approval (salon trial agreement) — local only */
  approved?: boolean
}
export interface IssuedRecord {
  id: string
  card: SignedCard
  createdAt: number
  clientRef?: string
}
export interface FormulaMeta { salt: string; verifier: { iv: string; ct: string } }
export interface FormulaRecord { id: string; createdAt: number; iv: string; ct: string }
export interface FormulaPlain { id: string; createdAt: number; ref: string; text: string }

/* ---------- Client Folio ---------- */
export async function saveToFolio(card: SignedCard, verified: boolean): Promise<FolioEntry> {
  const id = card.body.id
  const existing = await get<FolioEntry>(id, db('folio'))
  // Never let a price-free copy overwrite the full card the client already holds.
  if (existing && !existing.card.body.hp && card.body.hp) return existing
  const entry: FolioEntry = { id, card, savedAt: existing?.savedAt ?? Date.now(), verified, approved: existing?.approved }
  await set(id, entry, db('folio'))
  return entry
}
export async function listFolio(): Promise<FolioEntry[]> {
  const all = await entries<string, FolioEntry>(db('folio'))
  return all.map(([, v]) => v).sort((a, b) => b.savedAt - a.savedAt)
}
export const removeFromFolio = (id: string) => del(id, db('folio'))
export async function setApproved(id: string, approved: boolean) {
  const e = await get<FolioEntry>(id, db('folio'))
  if (e) await set(id, { ...e, approved }, db('folio'))
}
export const getOccasionDate = () => get<string>('occasion', db('meta'))
export const setOccasionDate = (d: string) => set('occasion', d, db('meta'))

/* ---------- Maison profile, keys, issued records ---------- */
export const getProfile = () => get<MaisonProfile>('profile', db('maison'))
export const saveProfile = (p: MaisonProfile) => set('profile', p, db('maison'))

/** First setup generates the Ed25519 (or ECDSA P-256) keypair locally. It never leaves the device except via backup. */
export async function ensureKeys(): Promise<StoredKeys> {
  const existing = await get<StoredKeys>('keys', db('maison'))
  if (existing) return existing
  const keys = await generateMaisonKeys()
  await set('keys', keys, db('maison'))
  return keys
}
export const getKeys = () => get<StoredKeys>('keys', db('maison'))

export const saveIssued = (r: IssuedRecord) => set(r.id, r, db('issued'))
export async function listIssued(): Promise<IssuedRecord[]> {
  const all = await entries<string, IssuedRecord>(db('issued'))
  return all.map(([, v]) => v).sort((a, b) => b.createdAt - a.createdAt)
}

/* ---------- Strictly local photos (never serialized to URLs) ---------- */
export type PhotoKind = 'before' | 'after'
export const savePhoto = (cardId: string, kind: PhotoKind, dataUrl: string) => set(`${cardId}:${kind}`, dataUrl, db('photos'))
export const getPhoto = (cardId: string, kind: PhotoKind) => get<string>(`${cardId}:${kind}`, db('photos'))
export const deletePhoto = (cardId: string, kind: PhotoKind) => del(`${cardId}:${kind}`, db('photos'))

/* ---------- PIN-locked Salon Formula Vault (AES-GCM, key derived from 4-digit PIN via PBKDF2) ---------- */
const te = new TextEncoder()
const td = new TextDecoder()
const subtle = () => globalThis.crypto.subtle

async function pinKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey'])
  return subtle().deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 150_000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  )
}
async function seal(key: CryptoKey, plain: string) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv }, key, te.encode(plain))
  return { iv: toB64u(iv), ct: toB64u(ct) }
}
async function open(key: CryptoKey, iv: string, ct: string): Promise<string> {
  return td.decode(await subtle().decrypt({ name: 'AES-GCM', iv: fromB64u(iv) as BufferSource }, key, fromB64u(ct) as BufferSource))
}
const VERIFIER = 'cireve-formula-vault'

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin)
export const hasPin = async () => !!(await get<FormulaMeta>('meta', db('formulas')))

export async function setupPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('PIN must be exactly 4 digits')
  if (await hasPin()) throw new Error('PIN already set')
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const verifier = await seal(await pinKey(pin, salt), VERIFIER)
  await set('meta', { salt: toB64u(salt), verifier } satisfies FormulaMeta, db('formulas'))
}
async function keyFor(pin: string): Promise<CryptoKey | null> {
  const meta = await get<FormulaMeta>('meta', db('formulas'))
  if (!meta || !isValidPin(pin)) return null
  const key = await pinKey(pin, fromB64u(meta.salt))
  try {
    return (await open(key, meta.verifier.iv, meta.verifier.ct)) === VERIFIER ? key : null
  } catch {
    return null
  }
}
export async function unlockPin(pin: string): Promise<boolean> {
  return (await keyFor(pin)) !== null
}
export async function addFormula(pin: string, ref: string, text: string): Promise<FormulaPlain> {
  const key = await keyFor(pin)
  if (!key) throw new Error('Wrong PIN')
  const id = toB64u(globalThis.crypto.getRandomValues(new Uint8Array(6)))
  const createdAt = Date.now()
  const rec: FormulaRecord = { id, createdAt, ...(await seal(key, JSON.stringify({ ref, text }))) }
  await set(`rec:${id}`, rec, db('formulas'))
  return { id, createdAt, ref, text }
}
export async function listFormulas(pin: string): Promise<FormulaPlain[]> {
  const key = await keyFor(pin)
  if (!key) throw new Error('Wrong PIN')
  const all = await entries<string, FormulaRecord | FormulaMeta>(db('formulas'))
  const out: FormulaPlain[] = []
  for (const [k, v] of all) {
    if (!String(k).startsWith('rec:')) continue
    const r = v as FormulaRecord
    const { ref, text } = JSON.parse(await open(key, r.iv, r.ct))
    out.push({ id: r.id, createdAt: r.createdAt, ref, text })
  }
  return out.sort((a, b) => b.createdAt - a.createdAt)
}
export const deleteFormula = (id: string) => del(`rec:${id}`, db('formulas'))

/* ---------- .cireve backup (export / import) ---------- */
export type BackupScope = 'folio' | 'maison' | 'all'
export interface Backup {
  format: 'cireve-backup'
  version: 1
  createdAt: string
  scope: BackupScope
  folio?: { entries: FolioEntry[]; occasion?: string }
  maison?: {
    profile?: MaisonProfile
    /** contains the Maison's private signing key — keep the file private */
    keys?: StoredKeys
    issued: IssuedRecord[]
    formulas: { meta?: FormulaMeta; records: FormulaRecord[] }
    photos: { key: string; dataUrl: string }[]
  }
}

export async function exportBackup(scope: BackupScope = 'all'): Promise<Backup> {
  const b: Backup = { format: 'cireve-backup', version: 1, createdAt: new Date().toISOString(), scope }
  if (scope !== 'maison') {
    b.folio = { entries: await listFolio(), occasion: await getOccasionDate() }
  }
  if (scope !== 'folio') {
    const fAll = await entries<string, FormulaRecord | FormulaMeta>(db('formulas'))
    const pAll = await entries<string, string>(db('photos'))
    b.maison = {
      profile: await getProfile(),
      keys: await getKeys(),
      issued: await listIssued(),
      formulas: {
        meta: fAll.find(([k]) => k === 'meta')?.[1] as FormulaMeta | undefined,
        records: fAll.filter(([k]) => String(k).startsWith('rec:')).map(([, v]) => v as FormulaRecord),
      },
      photos: pAll.map(([k, v]) => ({ key: String(k), dataUrl: v })),
    }
  }
  return b
}

export const serializeBackup = (b: Backup) => JSON.stringify(b)

export function parseBackup(text: string): Backup {
  let b: Backup
  try { b = JSON.parse(text) } catch { throw new Error('Not a valid .cireve file') }
  if (!b || b.format !== 'cireve-backup' || b.version !== 1) throw new Error('Not a valid .cireve file')
  return b
}

export interface ImportResult { folio: number; issued: number; formulas: number; photos: number }

/** Merges a backup into the local vaults. Seal status is always re-verified, never trusted from the file. */
export async function importBackup(input: Backup | string): Promise<ImportResult> {
  const b = typeof input === 'string' ? parseBackup(input) : input
  if (!b || b.format !== 'cireve-backup') throw new Error('Not a valid .cireve file')
  const res: ImportResult = { folio: 0, issued: 0, formulas: 0, photos: 0 }
  if (b.folio) {
    for (const e of b.folio.entries ?? []) {
      if (!e?.card?.body?.id) continue
      await set(e.id, { ...e, verified: await verifyCard(e.card) }, db('folio'))
      res.folio++
    }
    if (b.folio.occasion) await setOccasionDate(b.folio.occasion)
  }
  if (b.maison) {
    const m = b.maison
    if (m.profile) await saveProfile(m.profile)
    if (m.keys) await set('keys', m.keys, db('maison'))
    for (const r of m.issued ?? []) { await saveIssued(r); res.issued++ }
    if (m.formulas?.meta) await set('meta', m.formulas.meta, db('formulas'))
    for (const r of m.formulas?.records ?? []) { await set(`rec:${r.id}`, r, db('formulas')); res.formulas++ }
    for (const p of m.photos ?? []) { await set(p.key, p.dataUrl, db('photos')); res.photos++ }
  }
  return res
}

/** Wipes every local vault on this device. */
export async function wipeAll(): Promise<void> {
  for (const n of ['folio', 'meta', 'maison', 'issued', 'formulas', 'photos'] as StoreName[]) await clear(db(n))
}
