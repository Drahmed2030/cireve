// Generates iOS AppIcon + splash and Android mipmap/splash/notification icons from public/cireve-logo.jpg.
// Run from mobile/:  npm run assets   (after `cap add ios` / `cap add android`)
import sharp from 'sharp'
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const OBSIDIAN = { r: 0x0f, g: 0x11, b: 0x15 }
const SRC = 'public/cireve-logo.jpg'
const SQUARE = { left: 280, top: 0, width: 720, height: 720 } // medallion + wordmark, centred
const MEDALLION = { left: 430, top: 40, width: 420, height: 420 }

/** Logo on an opaque obsidian square. `lighten` melts the logo's near-black backdrop into #0F1115 so no box shows. */
async function logoOn(size, scale = 1, region = SQUARE) {
  const inner = Math.round(size * scale)
  const logo = await sharp(SRC).extract(region).resize(inner, inner, { kernel: 'lanczos3' }).png().toBuffer()
  const off = Math.round((size - inner) / 2)
  return sharp({ create: { width: size, height: size, channels: 3, background: OBSIDIAN } })
    .composite([{ input: logo, left: off, top: off, blend: 'lighten' }]).png().toBuffer()
}
const circle = (s) => Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`)
const out = (p, buf) => sharp(buf).png().toFile(p).then(() => console.log('  ✓', p))

// ---------- iOS ----------
const ios = 'ios/App/App/Assets.xcassets'
if (existsSync(ios)) {
  console.log('iOS')
  await sharp(await logoOn(1024, 1)).removeAlpha().png().toFile(`${ios}/AppIcon.appiconset/AppIcon-512@2x.png`)
  console.log('  ✓ AppIcon-512@2x.png (1024, no alpha)')
  const splash = await sharp({ create: { width: 2732, height: 2732, channels: 3, background: OBSIDIAN } })
    .composite([{ input: await sharp(SRC).extract(SQUARE).resize(900, 900).png().toBuffer(), left: 916, top: 916, blend: 'lighten' }]).png().toBuffer()
  for (const f of readdirSync(`${ios}/Splash.imageset`).filter((f) => f.endsWith('.png'))) await out(`${ios}/Splash.imageset/${f}`, splash)
}

// ---------- Android ----------
const res = 'android/app/src/main/res'
if (existsSync(res)) {
  console.log('Android')
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
  for (const [d, k] of Object.entries(dens)) {
    const dir = `${res}/mipmap-${d}`
    await out(`${dir}/ic_launcher.png`, await logoOn(Math.round(48 * k), 1))
    await out(`${dir}/ic_launcher_round.png`, await sharp(await logoOn(Math.round(48 * k), 1)).composite([{ input: circle(Math.round(48 * k)), blend: 'dest-in' }]).png().toBuffer())
    await out(`${dir}/ic_launcher_foreground.png`, await logoOn(Math.round(108 * k), 0.62)) // keeps the logo inside the 66% adaptive safe zone
    // white status-bar notification glyph (alpha = medallion luminance)
    const s = Math.round(24 * k)
    const mask = await sharp(SRC).extract(MEDALLION).resize(s, s).greyscale().linear(2.2, -60).raw().toBuffer()
    const white = Buffer.alloc(s * s * 3, 255)
    await sharp(white, { raw: { width: s, height: s, channels: 3 } }).joinChannel(mask, { raw: { width: s, height: s, channels: 1 } }).png().toFile(`${res}/drawable-${d}/ic_stat_cireve.png`).catch(async () => {
      await sharp({ create: { width: s, height: s, channels: 3, background: '#fff' } }).joinChannel(mask, { raw: { width: s, height: s, channels: 1 } }).png().toFile(`${res}/drawable-${d}/ic_stat_cireve.png`)
    })
  }
  writeFileSync(`${res}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F1115</color>\n</resources>\n')
  for (const dir of readdirSync(res).filter((d) => /^drawable(-(port|land))?(-(m|h|xh|xxh|xxxh)dpi)?$/.test(d))) {
    const p = join(res, dir, 'splash.png')
    if (!existsSync(p)) continue
    const { width, height } = await sharp(p).metadata()
    const logo = Math.round(Math.min(width, height) * 0.5)
    const buf = await sharp({ create: { width, height, channels: 3, background: OBSIDIAN } })
      .composite([{ input: await sharp(SRC).extract(SQUARE).resize(logo, logo).png().toBuffer(), left: Math.round((width - logo) / 2), top: Math.round((height - logo) / 2), blend: 'lighten' }]).png().toBuffer()
    await out(p, buf)
  }
}
console.log('done')
