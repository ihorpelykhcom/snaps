import { ArrowLeftRight, LayoutGrid, Plus } from 'lucide-react'
import { findCatalogVariant, getModelLabel } from '@/data/presets'
import type { DeviceItem } from '@/types/editor'
import { resolveMockupUrl } from '@/utils/mockupUrl'

interface DeviceSlotListProps {
  devices: DeviceItem[]
  selectedId: string
  onSelectDevice: (id: string) => void
  onAddDevice: () => void
  onSwapDevices: () => void
  renderCategoryIcon: (modelId: string, className?: string) => React.ReactNode
}

export function DeviceSlotList({
  devices,
  selectedId,
  onSelectDevice,
  onAddDevice,
  onSwapDevices,
  renderCategoryIcon,
}: DeviceSlotListProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-neutral-300">
          <LayoutGrid className="h-3.5 w-3.5 text-neutral-400" />
          Devices
        </span>
        {devices.length >= 2 && (
          <button
            type="button"
            title="Swap device order"
            onClick={onSwapDevices}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-neutral-400 transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <ArrowLeftRight className="h-3 w-3" />
            <span>Swap</span>
          </button>
        )}
      </div>

      <div className={`grid gap-1.5 ${devices.length === 1 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {devices.map((dev) => {
          const active = dev.id === selectedId
          const variant = findCatalogVariant(dev.modelId, dev.variantId)
          return (
            <button
              key={dev.id}
              type="button"
              onClick={() => onSelectDevice(dev.id)}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-[11px] transition-colors ${
                active
                  ? 'border-white/70 bg-white/[0.08] text-white'
                  : 'border-white/[0.06] bg-white/[0.02] text-neutral-400 hover:bg-white/[0.05]'
              }`}
            >
              {variant ? (
                <img
                  src={resolveMockupUrl(variant.imageSrc)}
                  alt={getModelLabel(dev.modelId)}
                  className="h-9 w-full object-contain"
                  loading="lazy"
                />
              ) : (
                renderCategoryIcon(dev.modelId, 'my-1.5 h-6 w-6')
              )}
              <span className="max-w-full truncate text-[10px] font-medium">
                {getModelLabel(dev.modelId)}
              </span>
            </button>
          )
        })}

        {devices.length < 3 && (
          <button
            type="button"
            title="Add device"
            onClick={onAddDevice}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-2 text-neutral-400 transition-colors hover:border-white/30 hover:bg-white/[0.06] hover:text-white"
          >
            <Plus className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  )
}
