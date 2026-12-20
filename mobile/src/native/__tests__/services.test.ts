import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' } }))
vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: vi.fn(), notification: vi.fn() },
  ImpactStyle: { Light: 'LIGHT', Medium: 'MEDIUM', Heavy: 'HEAVY' },
  NotificationType: { Success: 'SUCCESS', Warning: 'WARNING' },
}))
vi.mock('@capacitor/share', () => ({ Share: { canShare: vi.fn(), share: vi.fn() } }))
vi.mock('@capacitor/camera', () => ({
  Camera: { getPhoto: vi.fn() },
  CameraResultType: { Base64: 'base64', DataUrl: 'dataUrl' },
  CameraSource: { Camera: 'CAMERA', Photos: 'PHOTOS' },
}))
vi.mock('@capacitor/filesystem', () => ({ Filesystem: {}, Directory: { Data: 'DATA', Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' } }))
vi.mock('@aparajita/capacitor-biometric-auth', () => ({ BiometricAuth: { checkBiometry: vi.fn(), authenticate: vi.fn() } }))

import { Haptics } from '@capacitor/haptics'
import { Camera } from '@capacitor/camera'
import * as haptics from '../haptics'
import { shareLink } from '../share'
import { PRIVATE_CAPTURE_OPTIONS, capturePrivatePhoto } from '../camera'
import { deletePrivatePhoto, listPrivatePhotos, parsePhotoFileName, photoFileName, readPrivatePhoto, savePrivatePhoto } from '../privatePhotos'
import { authenticate, biometricStatus } from '../biometric'
import { MAX_CIRCLE, addToCircle } from '../circle'
import { decryptText, encryptText } from '../backup'
import type { MaisonProfile } from '../../core/lib/types'

describe('web fallbacks (no native shell)', () => {
  it('haptics never touch the native plugin and never throw', async () => {
    await haptics.tap(); await haptics.success(); await haptics.burst()
    expect(Haptics.impact).not.toHaveBeenCalled()
    expect(Haptics.notification).not.toHaveBeenCalled()
  })
  it('biometric reports unavailable so the UI falls back to the PIN', async () => {
    expect(await biometricStatus()).toEqual({ available: false, kind: 'none' })
    expect(await authenticate('x', 'PIN')).toBe('unavailable')
  })
  it('share falls back to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await shareLink({ title: 'T', text: 'hello', url: 'https://cireve.com/p#x' })).toBe('copied')
    expect(writeText).toHaveBeenCalledWith('hello\nhttps://cireve.com/p#x')
    vi.unstubAllGlobals()
  })
})

describe('private camera capture', () => {
  it('never saves to the gallery and returns Base64', () => {
    expect(PRIVATE_CAPTURE_OPTIONS.saveToGallery).toBe(false)
    expect(PRIVATE_CAPTURE_OPTIONS.resultType).toBe('base64')
  })
  it('maps plugin results and errors', async () => {
    vi.mocked(Camera.getPhoto).mockResolvedValueOnce({ base64String: 'AAAA', format: 'jpeg' } as never)
    expect(await capturePrivatePhoto()).toEqual({ ok: true, base64: 'AAAA', format: 'jpeg' })
    expect(Camera.getPhoto).toHaveBeenCalledWith(expect.objectContaining({ saveToGallery: false, resultType: 'base64' }))
    vi.mocked(Camera.getPhoto).mockRejectedValueOnce(new Error('User cancelled photos app'))
    expect(await capturePrivatePhoto()).toEqual({ ok: false, reason: 'cancelled' })
    vi.mocked(Camera.getPhoto).mockRejectedValueOnce(new Error('User denied access to camera'))
    expect(await capturePrivatePhoto()).toEqual({ ok: false, reason: 'denied' })
  })
})

describe('private photo storage (IndexedDB fallback)', () => {
  it('round-trips file names', () => {
    const f = photoFileName('Rose fitting/01', 'before', 1700000000000)
    expect(f).toBe('Rose_fitting_01.before.1700000000000.jpg')
    expect(parsePhotoFileName(f)).toEqual({ ref: 'Rose_fitting_01', kind: 'before', at: 1700000000000, file: f })
    expect(parsePhotoFileName('junk.png')).toBeNull()
  })
  it('saves, lists newest-first, reads and deletes', async () => {
    const a = await savePrivatePhoto('bride', 'before', 'QUJD', 1000)
    await savePrivatePhoto('bride', 'after', 'REVG', 2000)
    expect((await listPrivatePhotos()).map((m) => m.kind)).toEqual(['after', 'before'])
    expect(await readPrivatePhoto(a.file)).toBe('data:image/jpeg;base64,QUJD')
    await deletePrivatePhoto(a.file)
    expect(await readPrivatePhoto(a.file)).toBeNull()
  })
})

describe('Atelier Circle', () => {
  const base: MaisonProfile = { name: 'M', city: 'Riyadh', goldRate: 1, currency: 'SAR', circle: [] }
  it('adds, caps at two, and toggles off', () => {
    const r1 = addToCircle(base, 'Cartier', 'Paris'); expect(r1.status).toBe('added')
    const p1 = (r1 as { profile: MaisonProfile }).profile
    const p2 = (addToCircle(p1, 'Damas', 'Dubai') as { profile: MaisonProfile }).profile
    expect(p2.circle).toHaveLength(MAX_CIRCLE)
    expect(addToCircle(p2, 'Graff', 'London')).toEqual({ status: 'full' })
    expect(addToCircle(p2, 'Cartier', 'Paris')).toMatchObject({ status: 'removed', profile: { circle: [{ name: 'Damas', city: 'Dubai' }] } })
  })
})

describe('encrypted .cireve backup', () => {
  it('round-trips with the right passphrase only', async () => {
    const enc = await encryptText('{"secret":1}', 'correct horse', 1000)
    expect(JSON.stringify(enc)).not.toContain('secret')
    expect(await decryptText(JSON.stringify(enc), 'correct horse')).toBe('{"secret":1}')
    await expect(decryptText(enc, 'wrong pass')).rejects.toThrow(/Wrong passphrase/)
    await expect(decryptText('{"a":1}', 'correct horse')).rejects.toThrow(/encrypted/)
  })
  it('rejects short passphrases', async () => { await expect(encryptText('x', '123')).rejects.toThrow() })
})
