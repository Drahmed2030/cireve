import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AtelierLoupe3D from '../components/AtelierLoupe3D'
import * as vault from '../lib/vault'

export default function Loupe() {
  const nav = useNavigate()
  const [rate, setRate] = useState<number | undefined>(undefined)
  useEffect(() => { vault.getProfile().then((p) => setRate(p?.goldRate)).catch(() => undefined) }, [])
  return (
    <div className="px-4 py-8">
      <AtelierLoupe3D defaultGoldRate={rate} onSeal={() => nav('/studio?t=jewelry&loupe=1')} />
    </div>
  )
}
