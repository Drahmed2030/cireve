import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { usePrefs } from '../i18n'
const useGateLang = () => { const { lang, setLang } = usePrefs(); return { lang: lang as string, setLang: setLang as (l: 'en' | 'ar') => void } }

/**
 * Private Access Gate — CIREVE by Aurelia Digital Ltd.
 * Client-side preview gate: the app stays covered until a valid invite code is entered.
 * The unlock is remembered in localStorage under "cireve_access_code".
 */
const STORAGE_KEY = 'cireve_access_code'
const VALID_CODES = ["CIREVE-VIP-26","AURELIA-PRO-26","MAISON-DEMO-26"]

export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase()
}

export function isValidCode(raw: string): boolean {
  return VALID_CODES.includes(normalizeCode(raw))
}

function readStored(): boolean {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return !!v && isValidCode(v)
  } catch {
    return false
  }
}

const COPY = {
  en: {
    eyebrow: 'Private Preview',
    by: 'by Aurelia Digital Ltd',
    tagline: "Maison Seals and private occasion folios, reserved for invited houses and guests.",
    label: 'Invite code',
    placeholder: 'Enter your invite code',
    unlock: 'Unlock',
    invalid: 'This invite code is not recognised. Please check it and try again.',
    request: 'Request access',
    back: 'Back to Aurelia Digital',
    toggle: 'العربية',
    note: 'Access is reserved for invited guests and partners.',
  },
  ar: {
    eyebrow: 'معاينة خاصة',
    by: 'من Aurelia Digital Ltd',
    tagline: "أختام الدور وملفّات المناسبات الخاصة، محفوظة للدور والضيوف المدعوّين.",
    label: 'رمز الدعوة',
    placeholder: 'أدخل رمز الدعوة',
    unlock: 'فتح',
    invalid: 'رمز الدعوة غير معروف. يرجى التحقق منه والمحاولة مرة أخرى.',
    request: 'طلب الوصول',
    back: 'العودة إلى Aurelia Digital',
    toggle: 'English',
    note: 'الوصول مخصّص للضيوف والشركاء المدعوّين.',
  },
} as const

const css = `
.ag-root{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;overflow-x:hidden;display:flex;align-items:center;justify-content:center;padding:28px 18px;background:radial-gradient(120% 80% at 50% -10%, rgba(212,175,106,.16), transparent 60%), radial-gradient(90% 60% at 50% 110%, rgba(212,175,106,.08), transparent 60%), #0D0C0B;color:#F4EFE6;font-family:'Inter','IBM Plex Sans','IBM Plex Sans Arabic',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.ag-root[dir=rtl]{font-family:'IBM Plex Sans Arabic','Inter',system-ui,sans-serif}
.ag-root *{box-sizing:border-box}
.ag-card{position:relative;width:100%;max-width:440px;padding:44px 30px 32px;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.012));border:1px solid rgba(212,175,106,.28);box-shadow:0 30px 80px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.05);text-align:center}
.ag-card:before{content:'';position:absolute;inset:8px;border-radius:16px;border:1px solid rgba(212,175,106,.12);pointer-events:none}
.ag-lang{position:absolute;top:16px;inset-inline-end:16px;z-index:2;background:transparent;border:1px solid rgba(212,175,106,.4);color:#E8C988;border-radius:999px;padding:6px 13px;font-size:12.5px;letter-spacing:.02em;cursor:pointer;font-family:inherit}
.ag-lang:hover{border-color:#E8C988}
.ag-mark{display:flex;justify-content:center;margin:6px 0 18px}
.ag-eyebrow{font-size:11px;letter-spacing:.34em;text-transform:uppercase;color:#D4AF6A;margin:0 0 10px}
.ag-root[dir=rtl] .ag-eyebrow{letter-spacing:.08em}
.ag-title{font-family:'Cormorant Garamond','Cinzel',serif;font-weight:500;font-size:46px;line-height:1;letter-spacing:.22em;margin:0;padding-inline-start:.22em;background:linear-gradient(180deg,#F6E7C1,#D4AF6A 55%,#A8863F);-webkit-background-clip:text;background-clip:text;color:transparent}
.ag-root[dir=rtl] .ag-title{font-family:'Amiri','Cormorant Garamond',serif;letter-spacing:.12em;padding-inline-start:.12em}
.ag-by{margin:12px 0 0;font-size:12.5px;letter-spacing:.18em;text-transform:uppercase;color:rgba(244,239,230,.62)}
.ag-root[dir=rtl] .ag-by{letter-spacing:.02em}
.ag-rule{width:64px;height:1px;margin:22px auto;background:linear-gradient(90deg,transparent,#D4AF6A,transparent)}
.ag-tag{margin:0 auto 26px;max-width:330px;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:19px;line-height:1.5;color:rgba(244,239,230,.86)}
.ag-root[dir=rtl] .ag-tag{font-family:'Amiri',serif;font-style:normal;font-size:18px}
.ag-form{display:flex;flex-direction:column;gap:12px;text-align:start}
.ag-label{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(244,239,230,.66)}
.ag-root[dir=rtl] .ag-label{letter-spacing:.02em}
.ag-input{width:100%;height:52px;border-radius:12px;border:1px solid rgba(212,175,106,.38);background:rgba(0,0,0,.35);color:#F8F3E8;padding:0 16px;font-size:16px;letter-spacing:.12em;text-align:center;outline:none;font-family:'Inter',system-ui,sans-serif;direction:ltr}
.ag-input::placeholder{letter-spacing:.02em;color:rgba(244,239,230,.36)}
.ag-input:focus{border-color:#E8C988;box-shadow:0 0 0 3px rgba(232,201,136,.16)}
.ag-input[aria-invalid=true]{border-color:#C9785A}
.ag-btn{width:100%;height:52px;border-radius:12px;border:0;cursor:pointer;font-family:inherit;font-size:15px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#14110C;background:linear-gradient(135deg,#F1DCA8,#D4AF6A 50%,#B08D45);box-shadow:0 10px 30px rgba(212,175,106,.22)}
.ag-root[dir=rtl] .ag-btn{letter-spacing:.02em}
.ag-btn:hover{filter:brightness(1.06)}
.ag-err{min-height:20px;margin:2px 0 0;font-size:13px;color:#E7A18A;text-align:center}
.ag-note{margin:14px 0 0;font-size:12px;color:rgba(244,239,230,.45)}
.ag-foot{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;margin-top:22px;padding-top:18px;border-top:1px solid rgba(212,175,106,.14);font-size:13px}
.ag-foot a{color:#E8C988;text-decoration:none;border-bottom:1px solid rgba(232,201,136,.3);padding-bottom:1px}
.ag-foot a:hover{border-bottom-color:#E8C988}
.ag-copy{margin:18px 0 0;font-size:11px;letter-spacing:.08em;color:rgba(244,239,230,.38)}
@media (max-width:380px){.ag-card{padding:42px 20px 28px}.ag-title{font-size:38px}}
`

/** Aurelia Digital "A" monogram with the product emblem beneath. */
function GateEmblem() {
  return (
    <svg width="74" height="74" viewBox="0 0 80 80" role="img" aria-label="Aurelia Digital" fill="none">
      <defs>
        <linearGradient id="ag-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6E7C1" />
          <stop offset=".55" stopColor="#D4AF6A" />
          <stop offset="1" stopColor="#9C7A3C" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="37" stroke="url(#ag-gold)" strokeWidth="1.2" strokeOpacity=".55" />
      <path d="M62.5 24.5A28 28 0 1 0 66 47" stroke="url(#ag-gold)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="66.5" cy="35.5" r="2.6" fill="#D4AF6A" />
      <path d="M40 19 53 57h-6.2l-2.7-8.4H35.9L33.2 57H27z" fill="url(#ag-gold)" />
      <path d="M40 30.5 42.6 43h-5.2z" fill="#0B0A09" />
    </svg>
  )
}

export default function AccessGate({ children }: { children: ReactNode }) {
  const { lang, setLang } = useGateLang()
  const [unlocked, setUnlocked] = useState<boolean>(readStored)
  const [code, setCode] = useState('')
  const [error, setError] = useState(false)
  const t = COPY[lang === 'ar' ? 'ar' : 'en']
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    if (unlocked) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [unlocked])

  if (unlocked) return <>{children}</>

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (isValidCode(code)) {
      try {
        localStorage.setItem(STORAGE_KEY, normalizeCode(code))
      } catch {
        /* private mode: unlock for this session only */
      }
      setError(false)
      setUnlocked(true)
    } else {
      setError(true)
    }
  }

  return (
    <div className="ag-root" dir={dir} lang={lang} role="dialog" aria-modal="true" aria-labelledby="ag-title" data-testid="access-gate">
      <style>{css}</style>
      <div className="ag-card">
        <button type="button" className="ag-lang" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}>
          {t.toggle}
        </button>
        <div className="ag-mark">
          <GateEmblem />
        </div>
        <p className="ag-eyebrow">{t.eyebrow}</p>
        <h1 className="ag-title" id="ag-title">CIREVE</h1>
        <p className="ag-by">{t.by}</p>
        <div className="ag-rule" />
        <p className="ag-tag">{t.tagline}</p>
        <form className="ag-form" onSubmit={submit} noValidate>
          <label className="ag-label" htmlFor="ag-code">{t.label}</label>
          <input
            id="ag-code"
            className="ag-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder={t.placeholder}
            value={code}
            aria-invalid={error}
            aria-describedby="ag-err"
            onChange={(e) => {
              setCode(e.target.value)
              if (error) setError(false)
            }}
          />
          <button className="ag-btn" type="submit">{t.unlock}</button>
          <p className="ag-err" id="ag-err" role="alert">{error ? t.invalid : ''}</p>
        </form>
        <p className="ag-note">{t.note}</p>
        <div className="ag-foot">
          <a href="mailto:hello@talarive.com?subject=CIREVE%20private%20access">{t.request}</a>
          <a href="https://core.talarive.com">{t.back}</a>
        </div>
        <p className="ag-copy">© 2026 Aurelia Digital Ltd</p>
      </div>
    </div>
  )
}
