import { useEffect } from 'react'

export default function Toast({ msg, kind = 'info', onDone }: { msg: string; kind?: 'info' | 'error'; onDone: () => void }) {
  useEffect(() => { const id = setTimeout(onDone, 3200); return () => clearTimeout(id) }, [msg, onDone])
  return (
    <div role="status" className="fixed inset-x-4 z-50 rounded-xl px-4 py-3 text-sm text-center no-print"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)', background: kind === 'error' ? '#8a2b1f' : '#3F5A4B', color: '#fff' }}>{msg}</div>
  )
}
