import { usePrefs } from '../i18n'
import { UNITS_AR, type FieldDef } from '../core/schemas/templates'
import type { CardValue } from '../core/lib/types'

export default function Field({ f, value, onChange }: { f: FieldDef; value: CardValue | undefined; onChange: (v: CardValue) => void }) {
  const { l, lang } = usePrefs()
  const v = value ?? ''
  const label = <label className="lbl">{l(f.label)}{f.unit ? ` (${lang === 'ar' ? (UNITS_AR[f.unit] ?? f.unit) : f.unit})` : ''}</label>
  if (f.type === 'select')
    return <div>{label}<select className="input" value={String(v)} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{l(o.label)}</option>)}</select></div>
  if (f.type === 'textarea')
    return <div className="col-span-2">{label}<textarea className="input" value={String(v)} onChange={(e) => onChange(e.target.value)} /></div>
  if (f.type === 'number')
    return <div>{label}<input className="input num" type="number" inputMode="decimal" step="any" value={String(v)} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} /></div>
  return <div>{label}<input className="input" type={f.type === 'date' ? 'date' : 'text'} value={String(v)} onChange={(e) => onChange(e.target.value)} /></div>
}
