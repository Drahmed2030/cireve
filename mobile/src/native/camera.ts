import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'

export type CaptureResult = { ok: true; base64: string; format: string } | { ok: false; reason: 'cancelled' | 'denied' | 'failed' }

const classify = (e: unknown): 'cancelled' | 'denied' | 'failed' => {
  const m = String((e as Error)?.message ?? e)
  if (/cancel/i.test(m)) return 'cancelled'
  if (/denied|permission/i.test(m)) return 'denied'
  return 'failed'
}

/** Take a photo of a QR (camera) or pick one (library). Returned as a data URL for jsQR; never saved to the gallery. */
export async function photoForQr(source: 'camera' | 'library'): Promise<{ ok: true; dataUrl: string } | { ok: false; reason: 'cancelled' | 'denied' | 'failed' }> {
  try {
    const p = await Camera.getPhoto({
      quality: 90, resultType: CameraResultType.DataUrl, saveToGallery: false, correctOrientation: true,
      source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    })
    return p.dataUrl ? { ok: true, dataUrl: p.dataUrl } : { ok: false, reason: 'failed' }
  } catch (e) { return { ok: false, reason: classify(e) } }
}

/** Private before/after capture options: never touches the public photo library. */
export const PRIVATE_CAPTURE_OPTIONS = {
  quality: 82,
  resultType: CameraResultType.Base64,
  saveToGallery: false,
  correctOrientation: true,
  source: CameraSource.Camera,
  width: 1600,
} as const

export async function capturePrivatePhoto(): Promise<CaptureResult> {
  try {
    const p = await Camera.getPhoto({ ...PRIVATE_CAPTURE_OPTIONS })
    return p.base64String ? { ok: true, base64: p.base64String, format: p.format || 'jpeg' } : { ok: false, reason: 'failed' }
  } catch (e) { return { ok: false, reason: classify(e) } }
}
