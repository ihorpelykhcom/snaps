import {
  findCatalogModel,
  SHADOW_OPTIONS,
  VIRTUAL_MODELS,
} from '@/data/presets'
import type { DeviceItem } from '@/types/editor'
import { resolveMockupUrl } from '@/utils/mockupUrl'

interface DeviceStyleControlsProps {
  selected: DeviceItem
  onUpdateDevice: (id: string, patch: Partial<DeviceItem>) => void
}

export function DeviceStyleControls({ selected, onUpdateDevice }: DeviceStyleControlsProps) {
  const catalogModel = findCatalogModel(selected.modelId)
  const virtualModel = VIRTUAL_MODELS.find((v) => v.id === selected.modelId)

  return (
    <>
      <div>
        <span className="mb-2 block text-xs font-medium text-neutral-400">Style</span>
        {catalogModel ? (
          <div className="grid grid-cols-3 gap-2">
            {catalogModel.variants.map((variant) => {
              const active =
                selected.variantId === variant.id ||
                (!catalogModel.variants.some((v) => v.id === selected.variantId) &&
                  catalogModel.variants[0]?.id === variant.id)
              return (
                <button
                  key={variant.id}
                  type="button"
                  title={variant.label}
                  onClick={() => onUpdateDevice(selected.id, { variantId: variant.id })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-1.5 transition-colors ${
                    active
                      ? 'border-white/70 bg-white/[0.08] text-white'
                      : 'border-white/[0.06] bg-white/[0.02] text-neutral-400 hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex h-10 w-full items-center justify-center overflow-hidden rounded-md bg-neutral-900/70 p-1">
                    <img
                      src={resolveMockupUrl(variant.imageSrc)}
                      alt={variant.label}
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                  <span className="max-w-full truncate text-[10px] font-medium">
                    {variant.label}
                  </span>
                </button>
              )
            })}
          </div>
        ) : virtualModel ? (
          <div className="grid grid-cols-2 gap-2">
            {virtualModel.variants.map((variant) => {
              const active = selected.variantId === variant.id
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => onUpdateDevice(selected.id, { variantId: variant.id })}
                  className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-white/70 bg-white/[0.08] text-white'
                      : 'border-white/[0.06] bg-white/[0.02] text-neutral-400 hover:bg-white/[0.05]'
                  }`}
                >
                  {variant.label}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-neutral-400">Shadow</span>
        <div className="grid grid-cols-4 gap-1.5">
          {SHADOW_OPTIONS.map((sh) => {
            const active = selected.shadow === sh.id
            return (
              <button
                key={sh.id}
                type="button"
                onClick={() => onUpdateDevice(selected.id, { shadow: sh.id })}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-white/70 bg-white/[0.08] text-white'
                    : 'border-white/[0.06] bg-white/[0.02] text-neutral-400 hover:bg-white/[0.05]'
                }`}
              >
                <div
                  className={`h-5 w-5 rounded bg-neutral-200 ${
                    sh.id === 'spread'
                      ? 'shadow-[0_4px_10px_rgba(0,0,0,0.85)]'
                      : sh.id === 'hug'
                        ? 'shadow-[0_2px_4px_rgba(0,0,0,0.9)]'
                        : sh.id === 'adaptive'
                          ? 'shadow-[0_6px_12px_rgba(255,255,255,0.2)]'
                          : ''
                  }`}
                />
                <span>{sh.label}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="text-neutral-400">Opacity</span>
            <span className="font-mono text-neutral-200">{selected.shadowOpacity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={selected.shadowOpacity}
            onChange={(e) =>
              onUpdateDevice(selected.id, { shadowOpacity: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
          />
        </div>
      </div>
    </>
  )
}
