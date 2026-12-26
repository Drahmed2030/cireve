import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Gem, Pause, Play, RotateCcw, Stamp } from 'lucide-react'
import { usePrefs } from '../i18n'
import {
  DEFAULT_GOLD_RATE_SAR, DEFAULT_PLATINUM_RATE_SAR, LOUPE_METALS, LOUPE_PIECES, MAX_GRAMS, MIN_GRAMS,
  draftToJewelryData, saveLoupeDraft, valueLoupePiece, type LoupeMetal, type LoupePiece,
} from '../lib/loupe'
const vibrate = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* unsupported */ } }

export interface AtelierLoupe3DProps {
  /** Called after the inspection is handed to the existing wax-seal flow. */
  onSeal: (data: Record<string, string | number>) => void
  /** Maison's saved 24K gold rate (SAR / g), if any. */
  defaultGoldRate?: number
}

const GOLD: Record<LoupeMetal, number> = { '24K': 0xffc94a, '21K': 0xf2c35b, '18K': 0xe6c27a, Platinum: 0xe5e4e2 }

function goldMaterial(metal: LoupeMetal) {
  return new THREE.MeshPhysicalMaterial({
    color: GOLD[metal],
    metalness: 1,
    roughness: metal === 'Platinum' ? 0.18 : 0.22,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.6,
  })
}

function crystalMaterial(tint = 0xffffff) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    metalness: 0,
    roughness: 0.02,
    transmission: 0.92,
    thickness: 0.8,
    ior: 2.2,
    clearcoat: 1,
    envMapIntensity: 2.2,
    transparent: true,
  })
}

function buildRing(metal: LoupeMetal): THREE.Group {
  const g = new THREE.Group()
  const gold = goldMaterial(metal)
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 48, 160), gold)
  g.add(band)
  // Six-prong solitaire crown
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.26, 32), gold)
  crown.position.y = 1.12
  g.add(crown)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 12), gold)
    prong.position.set(Math.cos(a) * 0.27, 1.36, Math.sin(a) * 0.27)
    prong.rotation.z = -Math.cos(a) * 0.18
    prong.rotation.x = Math.sin(a) * 0.18
    g.add(prong)
  }
  // Brilliant-cut stone: crown + pavilion
  const stone = crystalMaterial(0xf8fbff)
  const crownGem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.14, 16), stone)
  crownGem.position.y = 1.5
  const pav = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.42, 16), stone)
  pav.rotation.x = Math.PI
  pav.position.y = 1.22
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.01, 16), stone)
  table.position.y = 1.575
  g.add(crownGem, pav, table)
  g.rotation.x = 0.35
  return g
}

function buildBullion(metal: LoupeMetal): THREE.Group {
  const g = new THREE.Group()
  const gold = goldMaterial(metal)
  const shape = new THREE.Shape()
  const w = 2.4, h = 1.25, r = 0.08
  shape.moveTo(-w / 2 + r, -h / 2)
  shape.lineTo(w / 2 - r, -h / 2)
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  shape.lineTo(w / 2, h / 2 - r)
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  shape.lineTo(-w / 2 + r, h / 2)
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  shape.lineTo(-w / 2, -h / 2 + r)
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4 })
  geo.center()
  const bar = new THREE.Mesh(geo, gold)
  g.add(bar)

  // Engraved hallmark, drawn on a canvas — no external texture.
  const c = document.createElement('canvas')
  c.width = 512; c.height = 256
  const ctx = c.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256)
    ctx.fillStyle = 'rgba(90,60,10,0.55)'
    ctx.textAlign = 'center'
    ctx.font = '600 54px Georgia, serif'
    ctx.fillText('CIREVE', 256, 78)
    ctx.font = '500 44px Georgia, serif'
    ctx.fillText(metal === 'Platinum' ? 'PLATINUM 950' : `FINE GOLD ${metal === '24K' ? '999.9' : metal === '21K' ? '875' : '750'}`, 256, 146)
    ctx.font = '400 30px Georgia, serif'
    ctx.fillText('AURELIA DIGITAL', 256, 204)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: 0.9, roughness: 0.45, color: 0xffffff }))
  plate.position.z = 0.235
  g.add(plate)

  // Pendant bail
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 20, 60), gold)
  bail.position.y = h / 2 + 0.2
  g.add(bail)
  g.rotation.x = -0.15
  return g
}

function buildFlacon(metal: LoupeMetal): THREE.Group {
  const g = new THREE.Group()
  const gold = goldMaterial(metal)
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xf3e6cf, metalness: 0, roughness: 0.04, transmission: 0.85, thickness: 1.2, ior: 1.5,
    clearcoat: 1, envMapIntensity: 1.8, transparent: true,
  })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 1.5, 8, 1), glass)
  body.position.y = -0.25
  body.rotation.y = Math.PI / 8
  g.add(body)
  const juice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.72, 1.05, 8, 1),
    new THREE.MeshPhysicalMaterial({ color: 0xc98a3a, roughness: 0.1, transmission: 0.6, thickness: 0.8, transparent: true, ior: 1.36 }),
  )
  juice.position.y = -0.42
  juice.rotation.y = Math.PI / 8
  g.add(juice)
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.78, 0.3, 8), glass)
  shoulder.position.y = 0.65
  shoulder.rotation.y = Math.PI / 8
  g.add(shoulder)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.3, 24), glass)
  neck.position.y = 0.92
  g.add(neck)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 32), gold)
  collar.position.y = 1.0
  g.add(collar)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.62, 8), gold)
  cap.position.y = 1.38
  cap.rotation.y = Math.PI / 8
  g.add(cap)
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), crystalMaterial(0xfff4dc))
  jewel.position.y = 1.76
  g.add(jewel)
  g.position.y = -0.2
  return g
}

function disposeGroup(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const mat of mats) {
      const mm = mat as THREE.MeshStandardMaterial
      mm.map?.dispose()
      mm.dispose()
    }
  })
}

function Stage({ piece, metal, spin, resetKey, label }: { piece: LoupePiece; metal: LoupeMetal; spin: boolean; resetKey: number; label: string }) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef<{ spin: boolean; rx: number; ry: number }>({ spin, rx: 0.1, ry: 0 })
  const [failed, setFailed] = useState(false)
  state.current.spin = spin

  useEffect(() => { state.current.rx = 0.1; state.current.ry = 0 }, [resetKey])

  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch { setFailed(true); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.touchAction = 'none'
    renderer.domElement.style.display = 'block'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    camera.position.set(0, 0.6, 5.4)
    camera.lookAt(0, 0, 0)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture

    const key = new THREE.SpotLight(0xfff1d6, 90, 20, Math.PI / 6, 0.5, 1.2)
    key.position.set(3, 5, 4)
    const rim = new THREE.DirectionalLight(0xdfe9ff, 2.4)
    rim.position.set(-4, 2, -3)
    const warm = new THREE.PointLight(0xe8c988, 18, 12)
    warm.position.set(-2.5, -1, 3)
    scene.add(key, rim, warm, new THREE.AmbientLight(0xffffff, 0.25))

    const pivot = new THREE.Group()
    const model = piece === 'ring' ? buildRing(metal) : piece === 'bullion' ? buildBullion(metal) : buildFlacon(metal)
    pivot.add(model)
    scene.add(pivot)

    // Obsidian plinth with a soft gold ring
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.12, 96), new THREE.MeshBasicMaterial({ color: 0x0c0d11 }))
    plinth.position.y = piece === 'ring' ? -1.25 : -1.35
    scene.add(plinth)
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.012, 12, 160), new THREE.MeshBasicMaterial({ color: 0xe8c988 }))
    halo.rotation.x = Math.PI / 2
    halo.position.y = plinth.position.y + 0.065
    scene.add(halo)

    const resize = () => {
      const w = el.clientWidth || 320
      const h = el.clientHeight || 320
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    let dragging = false
    let lx = 0, ly = 0
    const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; renderer.domElement.setPointerCapture?.(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      state.current.ry += (e.clientX - lx) * 0.01
      state.current.rx = Math.max(-1.2, Math.min(1.2, state.current.rx + (e.clientY - ly) * 0.008))
      lx = e.clientX; ly = e.clientY
    }
    const up = () => { dragging = false }
    const canvas = renderer.domElement
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('pointerleave', up)

    let raf = 0
    let last = performance.now()
    let visible = true
    const io = new IntersectionObserver((es) => { visible = es[0]?.isIntersecting ?? true })
    io.observe(el)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible) return
      if (state.current.spin && !dragging) state.current.ry += dt * 0.55
      pivot.rotation.y += (state.current.ry - pivot.rotation.y) * 0.18
      pivot.rotation.x += (state.current.rx - pivot.rotation.x) * 0.18
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('pointerleave', up)
      disposeGroup(scene)
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }, [piece, metal, resetKey])

  if (failed) return <div className="loupe-stage flex items-center justify-center text-sm" style={{ color: 'var(--muted)' }}>{label}</div>
  return <div ref={host} className="loupe-stage" role="img" aria-label={label} />
}

const PIECE_LABEL: Record<LoupePiece, { en: string; ar: string }> = {
  ring: { en: 'Solitaire ring', ar: 'خاتم سوليتير' },
  bullion: { en: 'Bullion / pendant', ar: 'سبيكة / تعليقة' },
  flacon: { en: 'Perfume flacon', ar: 'قارورة عطر' },
}
const METAL_LABEL: Record<LoupeMetal, { en: string; ar: string }> = {
  '24K': { en: '24K', ar: 'عيار ٢٤' },
  '21K': { en: '21K', ar: 'عيار ٢١' },
  '18K': { en: '18K', ar: 'عيار ١٨' },
  Platinum: { en: 'Platinum', ar: 'بلاتين' },
}

export default function AtelierLoupe3D({ onSeal, defaultGoldRate }: AtelierLoupe3DProps) {
  const { t, lang } = usePrefs()
  const [piece, setPiece] = useState<LoupePiece>('ring')
  const [metal, setMetal] = useState<LoupeMetal>('21K')
  const [grams, setGrams] = useState(8)
  const [goldRate, setGoldRate] = useState(defaultGoldRate && defaultGoldRate > 0 ? defaultGoldRate : DEFAULT_GOLD_RATE_SAR)
  const [platRate, setPlatRate] = useState(DEFAULT_PLATINUM_RATE_SAR)
  const [making, setMaking] = useState(0)
  const [vat, setVat] = useState(0)
  const [spin, setSpin] = useState(() => !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => { if (defaultGoldRate && defaultGoldRate > 0) setGoldRate(defaultGoldRate) }, [defaultGoldRate])

  const v = useMemo(
    () => valueLoupePiece({ metal, grams, goldRateSar: goldRate, platinumRateSar: platRate, makingPerGramSar: making, vatRate: vat }),
    [metal, grams, goldRate, platRate, making, vat],
  )
  const fmt = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)

  const seal = () => {
    vibrate([18, 40, 26])
    const draft = { piece, metal, grams: v.grams, goldRateSar: goldRate, platinumRateSar: platRate, totalSar: v.totalSar, at: Date.now() }
    saveLoupeDraft(draft)
    onSeal(draftToJewelryData(draft))
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 loupe">
      <div className="text-center">
        <div className="text-[10px] tracking-[.4em] uppercase gold-ink">{t('CIREVE · Atelier', 'CIREVE · الأتيليه')}</div>
        <h1 className="font-display text-4xl gold-text mt-1 flex items-center justify-center gap-2"><Gem className="w-6 h-6 gold-ink" strokeWidth={1.2} />{t('3D Atelier Loupe', 'عدسة الأتيليه ثلاثية الأبعاد')}</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{t('Turn the piece under studio light, inspect karat and purity, and seal the valuation in a wax envelope.', 'أديري القطعة تحت إضاءة الاستوديو، وافحصي العيار والنقاء، واختمي التقييم في ظرف شمعي.')}</p>
      </div>

      <div className="gold-frame"><div className="inner relative">
        <Stage piece={piece} metal={metal} spin={spin} resetKey={resetKey} label={t('Interactive 3D showcase. Drag to rotate.', 'عرض ثلاثي الأبعاد تفاعلي. اسحبي للتدوير.')} />
        <div className="absolute bottom-3 inset-x-0 flex justify-center gap-2 no-print">
          <button className="btn !py-1.5 !px-3 text-xs loupe-ctrl" onClick={() => { vibrate(6); setSpin((s) => !s) }} aria-pressed={spin}>
            {spin ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}{spin ? t('Pause', 'إيقاف') : t('Auto-spin', 'دوران تلقائي')}
          </button>
          <button className="btn !py-1.5 !px-3 text-xs loupe-ctrl" onClick={() => { vibrate(6); setResetKey((k) => k + 1) }}>
            <RotateCcw className="w-4 h-4" />{t('Reset view', 'إعادة الضبط')}
          </button>
        </div>
      </div></div>

      <div className="chips justify-start" role="listbox" aria-label={t('Piece', 'القطعة')}>
        {LOUPE_PIECES.map((p) => (
          <button key={p} className="chip" aria-pressed={piece === p} onClick={() => { vibrate(6); setPiece(p) }}>{t(PIECE_LABEL[p].en, PIECE_LABEL[p].ar)}</button>
        ))}
      </div>

      <div className="panel p-4 space-y-4">
        <div>
          <div className="lbl">{t('Karat & purity inspector', 'فاحص العيار والنقاء')}</div>
          <div className="grid grid-cols-4 gap-2">
            {LOUPE_METALS.map((m) => (
              <button key={m} className="chip !px-2 text-center" aria-pressed={metal === m} onClick={() => { vibrate(6); setMetal(m) }}>{t(METAL_LABEL[m].en, METAL_LABEL[m].ar)}</button>
            ))}
          </div>
          <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>
            {t(`Purity ${Math.round(v.purity * 1000) / 10}% · fineness ${v.fineness} · ${v.fineGrams} g pure metal`, `النقاء ${Math.round(v.purity * 1000) / 10}٪ · الدمغة ${v.fineness} · ${v.fineGrams} جم معدن صافٍ`)}
          </p>
        </div>

        <div>
          <label className="lbl" htmlFor="loupe-grams">{t('Weight', 'الوزن')} · <span className="num">{fmt(grams)}</span> {t('g', 'جم')}</label>
          <input id="loupe-grams" className="w-full loupe-range" type="range" min={MIN_GRAMS} max={250} step={0.1} value={Math.min(grams, 250)} onChange={(e) => setGrams(Number(e.target.value))} />
          <input className="input num mt-2" type="number" inputMode="decimal" min={MIN_GRAMS} max={MAX_GRAMS} step={0.1} value={grams} onChange={(e) => setGrams(Number(e.target.value))} aria-label={t('Weight in grams', 'الوزن بالجرام')} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div><label className="lbl">{t('24K gold rate / g (SAR)', 'سعر الذهب عيار ٢٤ / جم (ر.س)')}</label><input className="input num" type="number" inputMode="decimal" value={goldRate} onChange={(e) => setGoldRate(Number(e.target.value))} /></div>
          <div><label className="lbl">{t('Platinum rate / g (SAR)', 'سعر البلاتين / جم (ر.س)')}</label><input className="input num" type="number" inputMode="decimal" value={platRate} onChange={(e) => setPlatRate(Number(e.target.value))} /></div>
          <div><label className="lbl">{t('Making / g (optional)', 'المصنعية / جم (اختياري)')}</label><input className="input num" type="number" inputMode="decimal" value={making} onChange={(e) => setMaking(Number(e.target.value))} /></div>
          <div><label className="lbl">{t('VAT % (optional)', 'ضريبة القيمة المضافة ٪ (اختياري)')}</label><input className="input num" type="number" inputMode="decimal" value={vat} onChange={(e) => setVat(Number(e.target.value))} /></div>
        </div>

        <div className="crisp p-4 grid grid-cols-2 gap-3 items-end" aria-live="polite">
          <div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('Estimated value', 'القيمة التقديرية')}</div>
            <div className="num text-3xl font-display">{fmt(v.totalSar)} <span className="text-sm">SAR</span></div>
          </div>
          <div className="text-end">
            <div className="num text-2xl font-display">{fmt(v.totalUsd)} <span className="text-sm">USD</span></div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>{fmt(v.perGramSar)} {t('SAR / g', 'ر.س / جم')}</div>
          </div>
        </div>

        <button className="btn btn-gold btn-block" onClick={seal}><Stamp className="w-5 h-5" />{t('Seal in Wax Envelope', 'اختمي في ظرف الشمع')}</button>
        <p className="text-[11px] text-center" style={{ color: 'var(--muted)' }}>
          {lang === 'ar'
            ? 'تقدير إرشادي بأسعار تُدخلينها أنتِ — يُحسب ويُوقَّع على جهازك فقط، بلا خوادم.'
            : 'Indicative estimate from rates you enter — computed and signed on this device only, no servers.'}
        </p>
      </div>
    </div>
  )
}
