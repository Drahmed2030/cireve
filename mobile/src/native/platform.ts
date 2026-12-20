import { Capacitor } from '@capacitor/core'

/** True inside the iOS / Android shell; false in a browser, simulator preview or tests. */
export const isNative = (): boolean => {
  try { return Capacitor.isNativePlatform() } catch { return false }
}
export const platform = (): 'ios' | 'android' | 'web' => {
  try { return Capacitor.getPlatform() as 'ios' | 'android' | 'web' } catch { return 'web' }
}
