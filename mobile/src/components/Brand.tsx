/** Compact brand mark: the sculpted medallion zoomed into a gold ring on obsidian. */
export function BrandMark({ size = 40 }: { size?: number }) {
  const img = size * 1.55
  return (
    <span className="inline-block rounded-full p-[1.5px] shrink-0" style={{ width: size, height: size, background: 'linear-gradient(135deg,#e8c988,#9c7a3c,#f3dfae)' }}>
      <span className="block relative rounded-full overflow-hidden w-full h-full" style={{ background: '#0F1115' }}>
        <img src="/icons/icon-192.png" alt="" draggable={false}
          style={{ position: 'absolute', width: img, height: img, maxWidth: 'none', left: `calc(50% - ${img * 0.51}px)`, top: `calc(50% - ${img * 0.335}px)` }} />
      </span>
    </span>
  )
}
