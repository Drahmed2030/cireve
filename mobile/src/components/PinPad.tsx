import { useState } from 'react'
import { Delete } from 'lucide-react'
import * as haptics from '../native/haptics'

/** 4-digit thumb PIN pad. Calls onComplete once four digits are entered. */
export default function PinPad({ onComplete, error }: { onComplete: (pin: string) => void; error?: boolean }) {
  const [pin, setPin] = useState('')
  const press = (d: string) => {
    void haptics.tick()
    const next = (pin + d).slice(0, 4)
    setPin(next)
    if (next.length === 4) { setTimeout(() => setPin(''), 150); onComplete(next) }
  }
  return (
    <div className="max-w-[18rem] mx-auto">
      <div className="flex justify-center gap-3 my-4" aria-live="polite" dir="ltr">
        {[0, 1, 2, 3].map((i) => <span key={i} className="w-3.5 h-3.5 rounded-full border" style={{ borderColor: error ? '#c0493a' : 'var(--gold-ink)', background: i < pin.length ? 'var(--gold-ink)' : 'transparent' }} />)}
      </div>
      <div className="grid grid-cols-3 gap-3" dir="ltr">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} type="button" className="pin-key num" onClick={() => press(d)}>{d}</button>)}
        <span />
        <button type="button" className="pin-key num" onClick={() => press('0')}>0</button>
        <button type="button" className="pin-key flex items-center justify-center" aria-label="delete" onClick={() => { void haptics.tick(); setPin((p) => p.slice(0, -1)) }}><Delete className="w-5 h-5" /></button>
      </div>
    </div>
  )
}
