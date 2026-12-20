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

/** Compact brand mark for the header: the medallion cropped from the logo inside a gold ring. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-block rounded-full p-[1.5px] shadow-glow"
      style={{ width: size, height: size, background: 'linear-gradient(135deg,#e8c988,#9c7a3c,#f3dfae)' }}
    >
      <img src="/icons/icon-192.png" alt="" className="rounded-full w-full h-full object-cover" />
    </span>
  )
}
