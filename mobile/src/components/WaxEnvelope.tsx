import { useEffect, useState, type ReactNode } from 'react'
import { usePrefs } from '../i18n'
import { BrandMark } from './Brand'
import * as haptics from '../native/haptics'
import { TEMPLATES } from '../core/schemas/templates'
import type { CardBody } from '../core/lib/types'

type Phase = 'sealed' | 'glow' | 'lift' | 'open' | 'done'
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Digital Wax-Seal Gift Envelope. Shows the sealed envelope first; "Open Seal" runs
 * glow → seal lifts → flap opens → card fades up. Reduced motion reveals instantly.
 */
export default function WaxEnvelope({ maison, category, onOpened, children }: {
  maison: Pick<CardBody['maison'], 'name' | 'city'>
  category: CardBody['t']
  onOpened?: () => void
  children: ReactNode
}) {
  const { t, l } = usePrefs()
  const [phase, setPhase] = useState<Phase>('sealed')

  useEffect(() => {
    if (phase === 'sealed' || phase === 'done') return
    const next: Record<string, [Phase, number]> = { glow: ['lift', 650], lift: ['open', 700], open: ['done', 900] }
    const [p, ms] = next[phase]
    const id = setTimeout(() => setPhase(p), ms)
    return () => clearTimeout(id)
  }, [phase])
  useEffect(() => { if (phase === 'done') onOpened?.() }, [phase, onOpened])

  const start = () => { void haptics.burst(); setPhase(reduced() ? 'done' : 'glow') }
  if (phase === 'done') return <div className="wave-in">{children}</div>

  const lifted = phase === 'lift' || phase === 'open'
  const opened = phase === 'open'
  return (
    <div className="max-w-md mx-auto text-center" aria-live="polite">
      <div className="env" data-phase={phase}>
        <div className="env-back" />
        <div className="env-body">
          <div className="env-text">
            <div className="text-[10px] tracking-[.35em] uppercase gold-ink">{l(TEMPLATES[category].name)}</div>
            <div className="font-display text-3xl mt-2 leading-tight">{maison.name}</div>
            {maison.city && <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{maison.city}</div>}
          </div>
        </div>
        <div className="env-flap" style={{ transform: opened ? 'rotateX(180deg)' : 'none', zIndex: opened ? 0 : 3 }} />
        <div
          className={`env-seal ${phase === 'glow' ? 'env-pulse' : ''}`}
          style={{ opacity: lifted ? 0 : 1, transform: `translate(-50%,-50%) scale(${lifted ? 1.25 : 1}) translateY(${lifted ? -14 : 0}px)` }}
        ><BrandMark size={84} /></div>
      </div>
      <p className="mt-6 text-sm" style={{ color: 'var(--muted)' }}>{t('A sealed gift awaits you.', 'هديّة مختومة بانتظارك.')}</p>
      <button className="btn btn-gold mt-4" onClick={start} disabled={phase !== 'sealed'}>{t('Open Seal', 'افتحي الختم')}</button>
    </div>
  )
}
