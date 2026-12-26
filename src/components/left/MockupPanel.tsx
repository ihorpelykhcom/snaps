import { useRef, useState } from 'react'
import {
  ChevronsUpDown,
  Eye,
  EyeOff,
  ImagePlus,
  Laptop,
  Monitor,
  Smartphone,
  Square,
  Tablet,
  Trash2,
} from 'lucide-react'
import {
  findCatalogModel,
  findCatalogVariant,
  getModelLabel,
  getModelResolution,
} from '@/data/presets'
import type { DeviceItem, ImageFitMode } from '@/types/editor'
import { resolveMockupUrl } from '@/utils/mockupUrl'
import { DevicePickerModal } from './DevicePickerModal'
import { DeviceSlotList } from './DeviceSlotList'
import { DeviceStyleControls } from './DeviceStyleControls'

interface MockupPanelProps {
  devices: DeviceItem[]
  selectedDeviceId: string
  onSelectDevice: (id: string) => void
  onUpdateDevice: (id: string, patch: Partial<DeviceItem>) => void
  onAddDevice: () => void
  onSwapDevices: () => void
  onRemoveDevice: (id: string) => void
}

function DeviceCategoryIcon({ modelId, className }: { modelId: string; className?: string }) {
  const cat = findCatalogModel(modelId)?.category
  if (cat === 'MacBook' || cat === 'Windows Laptop') return <Laptop className={className} />
  if (cat === 'iOS' || cat === 'Android Phone') return <Smartphone className={className} />
  if (cat === 'iPadOS' || cat === 'Android Tablet') return <Tablet className={className} />
  if (cat === 'Mac Desktop' || cat === 'Windows Desktop' || modelId === 'virtual-browser') {
    return <Monitor className={className} />
  }
  return <Square className={className} />
}

export function MockupPanel({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onUpdateDevice,
  onAddDevice,
  onSwapDevices,
  onRemoveDevice,
}: MockupPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const selected = devices.find((d) => d.id === selectedDeviceId) ?? devices[0]

  if (!selected) return null

  const catalogVariant = findCatalogVariant(selected.modelId, selected.variantId)
  const resolution = getModelResolution(selected.modelId)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    onUpdateDevice(selected.id, { imageUrl: url })
    e.target.value = ''
  }

  return (
    <div className="space-y-5">
      <DeviceSlotList
        devices={devices}
        selectedId={selected.id}
        onSelectDevice={onSelectDevice}
        onAddDevice={onAddDevice}
        onSwapDevices={onSwapDevices}
        renderCategoryIcon={(modelId, className) => (
          <DeviceCategoryIcon modelId={modelId} className={className} />
        )}
      />

      {/* Visual Device Picker Trigger (Shots.so style) */}
      <div>
        <span className="mb-2 block text-xs font-medium text-neutral-400">Device</span>
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
            pickerOpen
              ? 'border-white/50 bg-white/[0.09]'
              : 'border-white/[0.08] bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.07]'
          }`}
        >
          <div className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg bg-neutral-900/80 p-1">
            {catalogVariant ? (
              <img
                src={resolveMockupUrl(catalogVariant.imageSrc)}
                alt={getModelLabel(selected.modelId)}
                className="h-full w-full object-contain"
              />
            ) : (
              <DeviceCategoryIcon modelId={selected.modelId} className="h-4 w-4 text-neutral-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-neutral-100">
              {getModelLabel(selected.modelId)}
            </div>
            <div className="truncate text-[10px] text-neutral-500">
              {resolution.replace(' × ', ' / ')}
            </div>
          </div>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
        </button>

        {pickerOpen && (
          <DevicePickerModal
            selectedModelId={selected.modelId}
            selectedVariantId={selected.variantId}
            onSelect={(modelId, variantId) =>
              onUpdateDevice(selected.id, { modelId, variantId })
            }
            onClose={() => setPickerOpen(false)}
          />
        )}
      </div>

      {/* Media Upload */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Media</span>
          {selected.imageUrl && (
            <button
              type="button"
              onClick={() => onUpdateDevice(selected.id, { imageUrl: null })}
              className="text-[11px] text-neutral-500 hover:text-neutral-200"
            >
              Clear
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={`group relative flex w-full items-center justify-center overflow-hidden rounded-xl border transition-colors ${
            selected.imageUrl
              ? 'border-white/12 bg-black/30 hover:border-white/25'
              : 'h-24 border-dashed border-white/15 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.06]'
          }`}
        >
          {selected.imageUrl ? (
            <>
              <img
                src={selected.imageUrl}
                alt="Uploaded media"
                className="block h-auto w-full"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  Replace image
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-neutral-400">
              <ImagePlus className="h-5 w-5" />
              <span className="text-[11px]">Upload or Paste (Ctrl+V)</span>
            </div>
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.avif,.webp,.heic,.heif,.svg,.bmp,.gif,.tiff"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Image Fit Mode */}
        {selected.imageUrl && (
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-white/[0.03] p-1">
            {(
              [
                { id: 'cover-top', label: 'Top' },
                { id: 'cover-center', label: 'Center' },
                { id: 'contain', label: 'Fit' },
              ] as { id: ImageFitMode; label: string }[]
            ).map((opt) => {
              const active = (selected.imageFit ?? 'cover-top') === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateDevice(selected.id, { imageFit: opt.id })}
                  className={`rounded-lg py-1 text-[10px] font-medium transition-colors ${
                    active
                      ? 'bg-white/[0.14] text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <DeviceStyleControls selected={selected} onUpdateDevice={onUpdateDevice} />

      {/* Bottom Hide / Delete */}
      <div className="grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
        <button
          type="button"
          onClick={() => onUpdateDevice(selected.id, { visible: !selected.visible })}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] py-2 text-xs font-medium text-neutral-300 hover:bg-white/[0.07]"
        >
          {selected.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{selected.visible ? 'Hide' : 'Show'}</span>
        </button>
        <button
          type="button"
          onClick={() => onRemoveDevice(selected.id)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  )
}
