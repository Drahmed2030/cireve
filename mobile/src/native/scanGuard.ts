/** Debounces repeated live-camera frames so one QR is only handled once per second. */
let last = ''
let at = 0
export default {
  accept(text: string, now = Date.now()): boolean {
    if (text === last && now - at < 1000) return false
    last = text; at = now
    return true
  },
  reset() { last = ''; at = 0 },
}
