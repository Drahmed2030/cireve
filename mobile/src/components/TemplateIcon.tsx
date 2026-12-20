import { Gem, Sparkles, Shirt, Briefcase, FlaskConical, Car, Watch } from 'lucide-react'
import type { TemplateDef } from '../core/schemas/templates'

const map = { Gem, Sparkles, Shirt, Briefcase, FlaskConical, Car, Watch }
export default function TemplateIcon({ name, className = 'w-5 h-5' }: { name: TemplateDef['icon']; className?: string }) {
  const I = map[name]
  return <I className={className} strokeWidth={1.25} />
}
