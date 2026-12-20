import { toPng } from 'html-to-image'
import { download } from './image'

/** High-res PNG of a rendered card (3x). Runs entirely in the browser. */
export async function saveCardPng(el: HTMLElement, name: string) {
  const bg = getComputedStyle(el).backgroundColor
  const url = await toPng(el, { pixelRatio: 3, cacheBust: true, backgroundColor: bg, filter: (n) => !(n as HTMLElement).dataset?.html2canvasIgnore })
  const blob = await (await fetch(url)).blob()
  download(`${name}.png`, blob, 'image/png')
}

export const printCard = () => window.print()

export async function copyText(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true } catch {
    const ta = document.createElement('textarea')
    ta.value = s; document.body.appendChild(ta); ta.select()
    const ok = document.execCommand('copy'); ta.remove(); return ok
  }
}
