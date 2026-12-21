import { Monitor, Square } from 'lucide-react'
import { VIRTUAL_MODELS } from '@/data/presets'

interface VirtualFrameCardsProps {
  selectedModelId: string
  onSelect: (modelId: string, variantId: string) => void
  onClose: () => void
}

export function VirtualFrameCards({
  selectedModelId,
  onSelect,
  onClose,
}: VirtualFrameCardsProps) {
  return (
    <>
      {VIRTUAL_MODELS.map((v) => {
        const isSelectedModel = v.id === selectedModelId
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => {
              onSelect(v.id, v.variants[0].id)
              onClose()
            }}
            className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-colors ${
              isSelectedModel
                ? 'border-white/75 bg-white/[0.06]'
                : 'border-white/[0.07] bg-[#1a1a1d] hover:border-white/25 hover:bg-white/[0.04]'
            }`}
          >
            <div>
              <div className="truncate text-[13px] font-semibold tracking-tight text-neutral-100">
                {v.name}
              </div>
              <div className="mt-0.5 text-[11px] text-neutral-500">
                {v.resolution.replace(' × ', ' / ')}
              </div>
            </div>

            <div className="my-4 flex h-28 items-center justify-center">
              <div className="flex h-20 w-32 flex-col overflow-hidden rounded-lg border border-white/15 bg-neutral-900">
                {v.id === 'virtual-browser' && (
                  <div className="flex items-center gap-1 border-b border-white/10 px-2 py-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-600" />
                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-600" />
                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-600" />
                  </div>
                )}
                <div className="flex flex-1 items-center justify-center text-neutral-600">
                  {v.id === 'virtual-browser' ? (
                    <Monitor className="h-5 w-5" />
                  ) : (
                    <Square className="h-5 w-5" />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {v.variants.map((vr) => (
                <span
                  key={vr.id}
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] text-neutral-300"
                >
                  {vr.label}
                </span>
              ))}
            </div>
          </button>
        )
      })}
    </>
  )
}
