import { useEffect, useState } from 'react'
import { BrandMark } from './Brand'

const KEY = 'cireve.signature.intro'
/** Total on-screen time stays under 1.4 s (hold + fade). */
const HOLD_MS = 1000
const FADE_MS = 320

function seen(): boolean {
  try { return sessionStorage.getItem(KEY) === '1' } catch { return false }
}
function mark() {
  try { sessionStorage.setItem(KEY, '1') } catch { /* private mode */ }
}

/** Aurelia Digital signature intro — obsidian & champagne gold, once per session, tap to dismiss. */
export default function SignatureIntro() {
  const [phase, setPhase] = useState<'show' | 'fade' | 'gone'>(() => (seen() ? 'gone' : 'show'))

  useEffect(() => {
    if (phase === 'gone') return
    const a = setTimeout(() => setPhase('fade'), HOLD_MS)
    const b = setTimeout(() => { mark(); setPhase('gone') }, HOLD_MS + FADE_MS)
    return () => { clearTimeout(a); clearTimeout(b) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'gone') return null
  return (
    <div
      className={`sig-intro ${phase === 'fade' ? 'sig-intro-out' : ''}`}
      role="presentation"
      onClick={() => { mark(); setPhase('gone') }}
      onTouchStart={() => { mark(); setPhase('gone') }}
    >
      <div className="sig-crest"><BrandMark size={92} /></div>
      <div className="sig-word font-display">CIREVE</div>
      <div className="sig-line" />
      <div className="sig-by">By Aurelia Digital</div>
    </div>
  )
}
