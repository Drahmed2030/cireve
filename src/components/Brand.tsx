/** The sculpted champagne-gold CIREVE medallion, framed in refined luminous gold. */
export function HeroSeal({ className = '' }: { className?: string }) {
  return (
    <div className={`gold-frame sheen ${className}`}>
      <div className="inner">
        <img src="/cireve-logo.jpg" alt="CIREVE — royal wax-seal diamond medallion" className="w-full h-auto block" width={1280} height={720} />
      </div>
    </div>
  )
}

/**
 * Compact brand mark: the sculpted medallion (without the wordmark) zoomed into
 * the centre of a gold ring, on obsidian, so nothing can touch or clip the border.
 */
export function BrandMark({ size = 40 }: { size?: number }) {
  const img = size * 1.55 // rendered logo width; the medallion then fills ~80% of the disc
  return (
    <span
      className="inline-block rounded-full p-[1.5px] shadow-glow shrink-0"
      style={{ width: size, height: size, background: 'linear-gradient(135deg,#e8c988,#9c7a3c,#f3dfae)' }}
    >
      <span className="block relative rounded-full overflow-hidden w-full h-full" style={{ background: '#0D0C0B' }}>
        <img
          src="/icons/icon-192.png"
          alt=""
          draggable={false}
          style={{ position: 'absolute', width: img, height: img, maxWidth: 'none', left: `calc(50% - ${img * 0.51}px)`, top: `calc(50% - ${img * 0.335}px)` }}
        />
      </span>
    </span>
  )
}
