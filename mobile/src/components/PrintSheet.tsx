import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import CardView from './CardView'
import type { SignedCard } from '../core/lib/types'

/** Boutique print layout (AirPrint / Android Print): the card + a black-on-white QR. Visible only in @media print. */
export default function PrintSheet({ card, link }: { card: SignedCard; link: string }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(link, { width: 640, margin: 1, errorCorrectionLevel: 'L' }).then((s) => alive && setQr(s)).catch(() => alive && setQr(''))
    return () => { alive = false }
  }, [link])
  return (
    <div id="print-sheet" className="print-only">
      <CardView card={card} verified />
      {qr && <img className="print-qr" src={qr} alt="QR" />}
      <div className="print-foot">CIREVE · Scan to verify the Maison Seal</div>
    </div>
  )
}
