import { BiometricAuth } from '@aparajita/capacitor-biometric-auth'
import { isNative } from './platform'

export interface BiometricStatus { available: boolean; kind: 'face' | 'touch' | 'none' }

/** Face ID / Touch ID / Android biometrics when present; `available:false` means "use the PIN" (web, simulator, nothing enrolled). */
export async function biometricStatus(): Promise<BiometricStatus> {
  if (!isNative()) return { available: false, kind: 'none' }
  try {
    const r = await BiometricAuth.checkBiometry()
    if (!r.isAvailable) return { available: false, kind: 'none' }
    const t = String(r.biometryType)
    // BiometryType: 1 touchId, 2 faceId (iOS) · 3 fingerprint, 4 face, 5 iris (Android)
    return { available: true, kind: t === '2' || t === '4' ? 'face' : 'touch' }
  } catch { return { available: false, kind: 'none' } }
}

export type AuthResult = 'ok' | 'cancelled' | 'unavailable' | 'failed'

export async function authenticate(reason: string, fallbackTitle: string): Promise<AuthResult> {
  const s = await biometricStatus()
  if (!s.available) return 'unavailable'
  try {
    await BiometricAuth.authenticate({ reason, cancelTitle: fallbackTitle, allowDeviceCredential: false, iosFallbackTitle: fallbackTitle, androidTitle: 'CIREVE', androidSubtitle: reason })
    return 'ok'
  } catch (e) {
    const code = String((e as { code?: string })?.code ?? '')
    return /cancel/i.test(code) || /cancel/i.test(String((e as Error)?.message)) ? 'cancelled' : 'failed'
  }
}
