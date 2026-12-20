import { useState } from 'react'
import { Copy, Check, MessageCircle } from 'lucide-react'
import { usePrefs } from '../i18n'
import { copyText } from '../lib/export'
import { whatsappUrl } from '../lib/payload'
import Qr from './Qr'

export default function ShareBlock({ title, link, message, qr = true }: { title: string; link: string; message: string; qr?: boolean }) {
  const { t } = usePrefs()
  const [done, setDone] = useState(false)
  return (
    <div className="panel p-4">
      <div className="text-sm font-semibold mb-3">{title}</div>
      <div className="flex gap-4 items-start flex-wrap">
        {qr && <Qr value={link} size={132} />}
        <div className="flex-1 min-w-[200px]">
          <input readOnly className="input num text-xs" value={link} onFocus={(e) => e.currentTarget.select()} dir="ltr" />
          <div className="flex gap-2 mt-3 flex-wrap">
            <button className="btn" onClick={async () => { await copyText(link); setDone(true); setTimeout(() => setDone(false), 1800) }}>
              {done ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {done ? t('Copied', 'تم النسخ') : t('Copy link', 'نسخ الرابط')}
            </button>
            <a className="btn" href={whatsappUrl(link, message)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" /> WhatsApp</a>
          </div>
          <div className="text-[11px] opacity-70 mt-2 num">{link.length} chars</div>
        </div>
      </div>
    </div>
  )
}
