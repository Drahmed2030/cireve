import { Directory, Filesystem } from '@capacitor/filesystem'
import { createStore, del, entries, get, set, type UseStore } from 'idb-keyval'
import { isNative } from './platform'

/**
 * App-private photo storage. Native: Filesystem `Directory.Data` (the app sandbox — never the
 * photo library, never uploaded). Web / simulator preview: IndexedDB.
 */
export type PhotoKind = 'before' | 'after'
export interface PhotoMeta { ref: string; kind: PhotoKind; at: number; file: string }

const DIR = 'private-photos'
let idb: UseStore | undefined
const store = () => (idb ??= createStore('cireve-private-photos', 'kv'))

const safeRef = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48) || 'photo'
/** Deterministic app-private file name, e.g. `rose-fitting.before.1700000000000.jpg`. */
export const photoFileName = (ref: string, kind: PhotoKind, at: number) => `${safeRef(ref)}.${kind}.${at}.jpg`
export const parsePhotoFileName = (file: string): PhotoMeta | null => {
  const m = /^(.+)\.(before|after)\.(\d+)\.jpg$/.exec(file)
  return m ? { ref: m[1], kind: m[2] as PhotoKind, at: Number(m[3]), file } : null
}

export async function savePrivatePhoto(ref: string, kind: PhotoKind, base64: string, at = Date.now()): Promise<PhotoMeta> {
  const file = photoFileName(ref, kind, at)
  if (isNative()) {
    await Filesystem.writeFile({ path: `${DIR}/${file}`, data: base64, directory: Directory.Data, recursive: true })
  } else {
    await set(file, base64, store())
  }
  return { ref: safeRef(ref), kind, at, file }
}

export async function listPrivatePhotos(): Promise<PhotoMeta[]> {
  let names: string[]
  if (isNative()) {
    try { names = (await Filesystem.readdir({ path: DIR, directory: Directory.Data })).files.map((f) => f.name) } catch { names = [] }
  } else {
    names = (await entries<string, string>(store())).map(([k]) => String(k))
  }
  return names.map(parsePhotoFileName).filter((x): x is PhotoMeta => !!x).sort((a, b) => b.at - a.at)
}

/** Returns a data URL for display. */
export async function readPrivatePhoto(file: string): Promise<string | null> {
  try {
    if (isNative()) {
      const r = await Filesystem.readFile({ path: `${DIR}/${file}`, directory: Directory.Data })
      return `data:image/jpeg;base64,${typeof r.data === 'string' ? r.data : await (r.data as Blob).text()}`
    }
    const b = await get<string>(file, store())
    return b ? `data:image/jpeg;base64,${b}` : null
  } catch { return null }
}

export async function deletePrivatePhoto(file: string): Promise<void> {
  if (isNative()) { try { await Filesystem.deleteFile({ path: `${DIR}/${file}`, directory: Directory.Data }) } catch { /* already gone */ } }
  else await del(file, store())
}
