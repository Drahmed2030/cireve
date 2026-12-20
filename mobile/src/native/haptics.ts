import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { isNative } from './platform'

const vibrate = (p: number | number[]) => {
  try { navigator.vibrate?.(p) } catch { /* unsupported */ }
}
const safe = async (fn: () => Promise<unknown>, fallback: () => void) => {
  if (!isNative()) { fallback(); return }
  try { await fn() } catch { fallback() }
}

/** Medium impact on every meaningful tap. */
export const tap = () => safe(() => Haptics.impact({ style: ImpactStyle.Medium }), () => vibrate(12))
/** Light tick for filter chips / tab changes. */
export const tick = () => safe(() => Haptics.impact({ style: ImpactStyle.Light }), () => vibrate(6))
/** Success notification — the wax seal has been stamped. */
export const success = () => safe(() => Haptics.notification({ type: NotificationType.Success }), () => vibrate([18, 40, 26]))
export const warning = () => safe(() => Haptics.notification({ type: NotificationType.Warning }), () => vibrate([30, 40, 30]))

/** Tactile burst for breaking the wax seal: heavy crack, then a decaying rattle. */
export async function burst(): Promise<void> {
  if (!isNative()) { vibrate([40, 30, 25, 30, 14, 30, 8]); return }
  try {
    await Haptics.impact({ style: ImpactStyle.Heavy })
    await new Promise((r) => setTimeout(r, 70))
    await Haptics.impact({ style: ImpactStyle.Medium })
    await new Promise((r) => setTimeout(r, 70))
    await Haptics.impact({ style: ImpactStyle.Light })
    await new Promise((r) => setTimeout(r, 90))
    await Haptics.notification({ type: NotificationType.Success })
  } catch { vibrate([40, 30, 25]) }
}
