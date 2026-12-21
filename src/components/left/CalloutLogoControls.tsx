import { ImagePlus } from 'lucide-react'
import type { CalloutItem, LogoCorner } from '@/types/editor'

interface CalloutLogoControlsProps {
  item: CalloutItem
  onUpdate: (patch: Partial<CalloutItem>) => void
  onPickLogo: () => void
}

const CORNERS: { id: LogoCorner; label: string }[] = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-right', label: 'Bottom Right' },
]

export function CalloutLogoControls({ item, onUpdate, onPickLogo }: CalloutLogoControlsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onPickLogo}
        className="flex h-14 w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-white/15 bg-neutral-900/70 p-2 hover:border-white/30"
      >
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <ImagePlus className="h-3.5 w-3.5" />
            Upload logo
          </span>
        )}
      </button>

      <div>
        <span className="mb-1 block text-[10px] text-neutral-400">Corner</span>
        <div className="grid grid-cols-2 gap-1">
          {CORNERS.map((c) => {
            const active = (item.corner ?? 'top-left') === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onUpdate({ corner: c.id })}
                className={`rounded-lg border py-1.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-white/60 bg-white/[0.12] text-white'
                    : 'border-white/[0.06] bg-white/[0.03] text-neutral-400 hover:bg-white/[0.07] hover:text-neutral-200'
                }`}
              >
                {c.label}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="mb-1 flex justify-between text-[10px]">
          <span className="text-neutral-400">Opacity</span>
          <span className="font-mono text-neutral-300">{item.opacity ?? 100}%</span>
        </div>
        <input
          type="range"
          min={10}
          max={100}
          value={item.opacity ?? 100}
          onChange={(e) => onUpdate({ opacity: Number(e.target.value) })}
          className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
        />
      </div>

      <div>
        <div className="mb-1 flex justify-between text-[10px]">
          <span className="text-neutral-400">Corners</span>
          <span className="font-mono text-neutral-300">{item.borderRadius ?? 12}px</span>
        </div>
        <input
          type="range"
          min={0}
          max={50}
          value={item.borderRadius ?? 12}
          onChange={(e) => onUpdate({ borderRadius: Number(e.target.value) })}
          className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
        />
      </div>
    </>
  )
}
