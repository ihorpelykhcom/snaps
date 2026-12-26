import { useRef } from 'react'
import { ArrowUpRight, FlipHorizontal2, FlipVertical2, ImagePlus, Tag, Trash2 } from 'lucide-react'
import type { CalloutItem, CalloutKind } from '@/types/editor'
import { CalloutLogoControls } from './CalloutLogoControls'

interface CalloutPanelProps {
  callouts: CalloutItem[]
  onAddCallout: (kind: CalloutKind, imageUrl?: string) => void
  onUpdateCallout: (id: string, patch: Partial<CalloutItem>) => void
  onRemoveCallout: (id: string) => void
}

const CALLOUT_COLORS = [
  '#ffffff',
  '#09090b',
  '#38bdf8',
  '#f472b6',
  '#fbbf24',
  '#34d399',
]

export function CalloutPanel({
  callouts,
  onAddCallout,
  onUpdateCallout,
  onRemoveCallout,
}: CalloutPanelProps) {
  const newLogoInputRef = useRef<HTMLInputElement>(null)
  const replaceLogoInputRef = useRef<HTMLInputElement>(null)
  const replaceTargetIdRef = useRef<string | null>(null)

  const handleNewLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    onAddCallout('logo', url)
    e.target.value = ''
  }

  const handleReplaceLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const targetId = replaceTargetIdRef.current
    if (file && targetId) {
      const url = URL.createObjectURL(file)
      onUpdateCallout(targetId, { imageUrl: url })
    }
    e.target.value = ''
  }

  return (
    <div className="space-y-5">
      <input
        ref={newLogoInputRef}
        type="file"
        accept="image/*,.svg,.webp,.avif,.png,.jpg,.jpeg"
        onChange={handleNewLogoFile}
        className="hidden"
      />
      <input
        ref={replaceLogoInputRef}
        type="file"
        accept="image/*,.svg,.webp,.avif,.png,.jpg,.jpeg"
        onChange={handleReplaceLogoFile}
        className="hidden"
      />

      {/* Add Callout Buttons */}
      <div>
        <span className="mb-2 block text-xs font-medium text-neutral-400">Add Callout</span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onAddCallout('badge')}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.03] py-2.5 text-[11px] font-medium text-neutral-300 transition-all duration-150 ease-out hover:border-white/25 hover:bg-white/[0.07] hover:text-white active:scale-[0.98]"
          >
            <Tag className="h-4 w-4 text-neutral-300" />
            <span>Badge</span>
          </button>
          <button
            type="button"
            onClick={() => onAddCallout('arrow')}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.03] py-2.5 text-[11px] font-medium text-neutral-300 transition-all duration-150 ease-out hover:border-white/25 hover:bg-white/[0.07] hover:text-white active:scale-[0.98]"
          >
            <ArrowUpRight className="h-4 w-4 text-neutral-300" />
            <span>Arrow</span>
          </button>
          <button
            type="button"
            onClick={() => newLogoInputRef.current?.click()}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.03] py-2.5 text-[11px] font-medium text-neutral-300 transition-all duration-150 ease-out hover:border-white/25 hover:bg-white/[0.07] hover:text-white active:scale-[0.98]"
          >
            <ImagePlus className="h-4 w-4 text-neutral-300" />
            <span>Logo</span>
          </button>
        </div>
        <p className="mt-2 text-[10px] text-neutral-500">
          Drag any callout directly on the canvas to position it.
        </p>
      </div>

      {/* Active Callouts List */}
      {callouts.length > 0 && (
        <div className="space-y-3">
          <span className="block text-xs font-medium text-neutral-400">
            Layers ({callouts.length})
          </span>

          {callouts.map((item) => (
            <div
              key={item.id}
              className="space-y-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-neutral-200 capitalize">
                  {item.kind}
                </span>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => onRemoveCallout(item.id)}
                  className="rounded p-1 text-neutral-500 hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {item.kind === 'badge' && (
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateCallout(item.id, { text: e.target.value })}
                  placeholder="Badge text..."
                  className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white outline-none focus:border-white/30"
                />
              )}

              {item.kind === 'logo' && (
                <CalloutLogoControls
                  item={item}
                  onUpdate={(patch) => onUpdateCallout(item.id, patch)}
                  onPickLogo={() => {
                    replaceTargetIdRef.current = item.id
                    replaceLogoInputRef.current?.click()
                  }}
                />
              )}

              {/* Size Slider */}
              <div>
                <div className="mb-1 flex justify-between text-[10px]">
                  <span className="text-neutral-400">Size</span>
                  <span className="font-mono text-neutral-300">{item.size}px</span>
                </div>
                <input
                  type="range"
                  min={item.kind === 'logo' ? 24 : item.kind === 'arrow' ? 36 : 11}
                  max={item.kind === 'logo' ? 220 : item.kind === 'arrow' ? 140 : 28}
                  value={item.size}
                  onChange={(e) =>
                    onUpdateCallout(item.id, { size: Number(e.target.value) })
                  }
                  className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
                />
              </div>

              {/* Rotation & Flip Controls for Arrow */}
              {item.kind === 'arrow' && (
                <div className="space-y-2">
                  <div>
                    <div className="mb-1 flex justify-between text-[10px]">
                      <span className="text-neutral-400">Angle</span>
                      <span className="font-mono text-neutral-300">{item.rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={item.rotation}
                      onChange={(e) =>
                        onUpdateCallout(item.id, { rotation: Number(e.target.value) })
                      }
                      className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateCallout(item.id, { flipX: !item.flipX })}
                      className={`flex items-center justify-center gap-1 rounded-lg border py-1 text-[10px] font-medium transition-colors ${
                        item.flipX
                          ? 'border-white/60 bg-white/[0.12] text-white'
                          : 'border-white/[0.06] bg-white/[0.03] text-neutral-400 hover:bg-white/[0.07] hover:text-neutral-200'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3 w-3" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateCallout(item.id, { flipY: !item.flipY })}
                      className={`flex items-center justify-center gap-1 rounded-lg border py-1 text-[10px] font-medium transition-colors ${
                        item.flipY
                          ? 'border-white/60 bg-white/[0.12] text-white'
                          : 'border-white/[0.06] bg-white/[0.03] text-neutral-400 hover:bg-white/[0.07] hover:text-neutral-200'
                      }`}
                    >
                      <FlipVertical2 className="h-3 w-3" />
                      <span>Flip V</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Color Swatches (for Badge & Arrow) */}
              {item.kind !== 'logo' && (
                <div className="grid grid-cols-6 gap-1">
                  {CALLOUT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onUpdateCallout(item.id, { color: c })}
                      className={`h-5 rounded-md border ${
                        item.color === c
                          ? 'border-white ring-1 ring-white/40'
                          : 'border-white/15'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
