import { Share } from '@capacitor/share'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { isNative } from './platform'

export interface ShareInput { title: string; text: string; url?: string; dialogTitle?: string }
export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/** Native share sheet / AirDrop; Web Share API or clipboard when running in a browser. */
export async function shareLink(input: ShareInput): Promise<ShareResult> {
  try {
    if (isNative()) {
      const can = await Share.canShare()
      if (can.value) { await Share.share({ title: input.title, text: input.text, url: input.url, dialogTitle: input.dialogTitle ?? input.title }); return 'shared' }
    } else if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: input.title, text: input.text, url: input.url })
      return 'shared'
    }
    const blob = [input.text, input.url].filter(Boolean).join('\n')
    await navigator.clipboard.writeText(blob)
    return 'copied'
  } catch (e) {
    const msg = String((e as Error)?.message ?? e)
    return /cancel|abort|dismiss/i.test(msg) || (e as Error)?.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}

/** Shares a text file (e.g. an encrypted .cireve backup) through the native sheet. */
export async function shareFile(opts: { filename: string; mime: string; data: string; title: string }): Promise<ShareResult> {
  try {
    if (isNative()) {
      const w = await Filesystem.writeFile({ path: opts.filename, data: opts.data, directory: Directory.Cache, encoding: Encoding.UTF8 })
      await Share.share({ title: opts.title, files: [w.uri], dialogTitle: opts.title })
      return 'shared'
    }
    const url = URL.createObjectURL(new Blob([opts.data], { type: opts.mime }))
    const a = document.createElement('a')
    a.href = url; a.download = opts.filename; document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return 'shared'
  } catch (e) {
    return /cancel|abort|dismiss/i.test(String((e as Error)?.message ?? e)) ? 'cancelled' : 'failed'
  }
}

/** AirPrint / Android Print via the system print dialog (the @media print card layout is in index.css). */
export const printCard = () => { try { window.print() } catch { /* unsupported */ } }
