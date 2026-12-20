import { fromB64u, toB64u } from '../core/lib/b64'
import { exportBackup, importBackup, serializeBackup, type ImportResult } from '../core/lib/vault'

/**
 * Passphrase-encrypted .cireve backup (AES-256-GCM, key from PBKDF2-SHA256, 210k iterations).
 * The signing key and client cards leave the device only inside this envelope.
 */
export interface EncryptedBackup { format: 'cireve-backup-enc'; version: 1; kdf: 'PBKDF2-SHA256'; iter: number; salt: string; iv: string; ct: string }

const ITER = 210_000
const te = new TextEncoder()
const subtle = () => globalThis.crypto.subtle

async function key(pass: string, salt: Uint8Array, iter: number) {
  const base = await subtle().importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey'])
  return subtle().deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function encryptText(plain: string, pass: string, iter = ITER): Promise<EncryptedBackup> {
  if (pass.length < 6) throw new Error('Passphrase must be at least 6 characters')
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv }, await key(pass, salt, iter), te.encode(plain))
  return { format: 'cireve-backup-enc', version: 1, kdf: 'PBKDF2-SHA256', iter, salt: toB64u(salt), iv: toB64u(iv), ct: toB64u(ct) }
}

export async function decryptText(file: string | EncryptedBackup, pass: string): Promise<string> {
  let b: EncryptedBackup
  try { b = typeof file === 'string' ? JSON.parse(file) : file } catch { throw new Error('Not a valid .cireve file') }
  if (!b || b.format !== 'cireve-backup-enc' || b.version !== 1) throw new Error('Not an encrypted .cireve file')
  try {
    const pt = await subtle().decrypt({ name: 'AES-GCM', iv: fromB64u(b.iv) as BufferSource }, await key(pass, fromB64u(b.salt), b.iter), fromB64u(b.ct) as BufferSource)
    return new TextDecoder().decode(pt)
  } catch { throw new Error('Wrong passphrase or damaged file') }
}

export async function createEncryptedBackup(pass: string): Promise<string> {
  return JSON.stringify(await encryptText(serializeBackup(await exportBackup('all')), pass))
}
export async function restoreEncryptedBackup(file: string, pass: string): Promise<ImportResult> {
  return importBackup(await decryptText(file, pass))
}
