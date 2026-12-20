import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** Client-side QR. Always black on white for scanner reliability under shop lighting. */
export default function Qr({ value, size = 168, label }: { value: string; size?: number; label?: string }) {
  const [src, setSrc] = useState('')
  const [tooBig, setTooBig] = useState(false)
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(value, { width: size * 2, margin: 1, errorCorrectionLevel: 'L', color: { dark: '#000000', light: '#ffffff' } })
      .then((s) => { if (alive) { setSrc(s); setTooBig(false) } })
      .catch(() => alive && setTooBig(true))
    return () => { alive = false }
  }, [value, size])
  if (tooBig) return <div className="text-xs opacity-70">QR unavailable (link too long) — use the link.</div>
  return src ? <img src={src} width={size} height={size} alt={label ?? 'QR code'} className="rounded-lg bg-white p-1" /> : <div style={{ width: size, height: size }} />
}
