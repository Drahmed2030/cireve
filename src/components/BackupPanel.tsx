import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { usePrefs } from '../i18n'
import { exportBackup, importBackup, serializeBackup, type BackupScope } from '../lib/vault'
import { download } from '../lib/image'

export default function BackupPanel({ scope, onDone }: { scope: BackupScope; onDone?: () => void }) {
  const { t } = usePrefs()
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  return (
    <div className="panel p-4">
      <div className="text-sm font-semibold">{t('Backup (.cireve)', 'نسخة احتياطية (.cireve)')}</div>
      <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
        {scope === 'maison'
          ? t('Includes your Maison signing key, issued cards, encrypted formulas and local photos. Keep this file private.', 'تشمل مفتاح توقيع الدار والبطاقات الصادرة والتركيبات المشفرة والصور المحلية. احتفظي بالملف بسرية.')
          : t('Keeps your Folio safe even if Safari clears site data. Stored on your device, shared with no one.', 'تحفظ مجلّدك حتى لو مسح Safari بيانات المواقع. تُحفظ على جهازك ولا تُشارك مع أحد.')}
      </p>
      <div className="flex gap-2 mt-3 flex-wrap">
        <button className="btn" onClick={async () => {
          const b = await exportBackup(scope)
          download(`cireve-${scope}-${new Date().toISOString().slice(0, 10)}.cireve`, serializeBackup(b), 'application/json')
        }}><Download className="w-4 h-4" /> {t('Export Backup', 'تصدير نسخة')}</button>
        <button className="btn" onClick={() => input.current?.click()}><Upload className="w-4 h-4" /> {t('Import Backup', 'استيراد نسخة')}</button>
        <input ref={input} type="file" accept=".cireve,application/json" hidden onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            const r = await importBackup(await f.text())
            setMsg(t(`Restored: ${r.folio} cards, ${r.issued} issued, ${r.formulas} formulas, ${r.photos} photos.`, `تمت الاستعادة: ${r.folio} بطاقة، ${r.issued} صادرة، ${r.formulas} تركيبة، ${r.photos} صورة.`))
            onDone?.()
          } catch { setMsg(t('That file is not a valid .cireve backup.', 'هذا الملف ليس نسخة .cireve صالحة.')) }
        }} />
      </div>
      {msg && <p className="text-xs mt-3" role="status">{msg}</p>}
    </div>
  )
}
